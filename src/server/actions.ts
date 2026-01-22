import { getClient, getStatus, destroyClient, initWhatsApp, requestPairingCode } from './whatsappSetup.js';
import { checkUserApproval, checkIsAdmin, checkAdminAccess } from './auth.js';

// Helper for delay
const wait = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Create a new template
 */
export const createTemplate = async (args: any, context: any) => {
  if (!context.user) {
    throw new Error('Not authenticated');
  }

  checkUserApproval(context.user);

  const { name, content, variables } = args;

  return await context.entities.Template.create({
    data: {
      name,
      content,
      variables: JSON.stringify(variables),
      userId: context.user.id
    }
  });
};

/**
 * Update a template
 */
export const updateTemplate = async (args: any, context: any) => {
  if (!context.user) {
    throw new Error('Not authenticated');
  }

  checkUserApproval(context.user);

  const { id, name, content, variables } = args;

  // Verify template belongs to user
  const template = await context.entities.Template.findUnique({
    where: { id }
  });

  if (!template || template.userId !== context.user.id) {
    throw new Error('Template not found or access denied');
  }

  return await context.entities.Template.update({
    where: { id },
    data: {
      name,
      content,
      variables: JSON.stringify(variables)
    }
  });
};

/**
 * Delete a template
 */
export const deleteTemplate = async (args: any, context: any) => {
  if (!context.user) {
    throw new Error('Not authenticated');
  }

  checkUserApproval(context.user);

  const { id } = args;

  // Verify template belongs to user
  const template = await context.entities.Template.findUnique({
    where: { id }
  });

  if (!template || template.userId !== context.user.id) {
    throw new Error('Template not found or access denied');
  }

  return await context.entities.Template.delete({
    where: { id }
  });
};

/**
 * Send bulk messages
 */
export const sendBulkMessages = async (args: any, context: any) => {
  if (!context.user) {
    throw new Error('Not authenticated');
  }

  checkUserApproval(context.user);

  if (!getStatus()) {
    throw new Error("WhatsApp is not connected! Please scan QR code first.");
  }

  const client = getClient();
  if (!client) {
    throw new Error("WhatsApp client not initialized");
  }

  const { csvRows, templateId, campaignName } = args;

  // Ensure templateId is an integer
  const parsedTemplateId = typeof templateId === 'string' ? parseInt(templateId, 10) : templateId;

  if (isNaN(parsedTemplateId)) {
    throw new Error('Invalid template ID');
  }

  // Fetch template
  const template = await context.entities.Template.findUnique({
    where: { id: parsedTemplateId }
  });

  if (!template || template.userId !== context.user.id) {
    throw new Error('Template not found or access denied');
  }

  // Create campaign
  const campaign = await context.entities.Campaign.create({
    data: {
      name: campaignName,
      status: 'Running',
      templateId: templateId,
      userId: context.user.id
    }
  });

  const logs: any[] = [];
  const variables = JSON.parse(template.variables);

  console.log(`🚀 Starting campaign: ${campaignName} (${csvRows.length} recipients)`);

  // Loop through CSV rows
  for (let i = 0; i < csvRows.length; i++) {
    const row = csvRows[i];
    const { phone } = row;

    // 1. Sanitize Phone Number
    let cleanPhone = phone.replace(/[^0-9]/g, '');

    // Add country code if missing (India)
    if (cleanPhone.length === 10) cleanPhone = '91' + cleanPhone;

    const chatId = `${cleanPhone}@c.us`;

    // 2. Check Blacklist
    const isBlacklisted = await context.entities.Blacklist.findUnique({
      where: { phone: cleanPhone }
    });

    if (isBlacklisted) {
      console.log(`⏭️  Skipping blacklisted: ${cleanPhone}`);

      const message = compileTemplate(template.content, row, variables);

      await context.entities.MessageLog.create({
        data: {
          phone: cleanPhone,
          message: message,
          status: 'Skipped',
          error: 'Recipient is blacklisted',
          campaignId: campaign.id
        }
      });

      logs.push({ phone: cleanPhone, status: 'Skipped' });
      continue;
    }

    // 3. Compile Message
    const message = compileTemplate(template.content, row, variables);

    try {
      // 4. SEND MESSAGE
      await client.sendMessage(chatId, message);
      console.log(`✅ [${i + 1}/${csvRows.length}] Sent to ${cleanPhone}`);

      // Log success
      await context.entities.MessageLog.create({
        data: {
          phone: cleanPhone,
          message: message,
          status: 'Sent',
          campaignId: campaign.id
        }
      });

      logs.push({ phone: cleanPhone, status: 'Sent' });

      // 5. *** CRITICAL: RANDOM DELAY (Throttling) ***
      if (i < csvRows.length - 1) {
        const delay = Math.floor(Math.random() * (15000 - 5000 + 1) + 5000);
        console.log(`⏳ Waiting ${delay / 1000} seconds...`);
        await wait(delay);
      }

    } catch (error: any) {
      console.error(`❌ Failed to send to ${cleanPhone}:`, error.message);

      await context.entities.MessageLog.create({
        data: {
          phone: cleanPhone,
          message: message,
          status: 'Failed',
          error: error.message,
          campaignId: campaign.id
        }
      });

      logs.push({ phone: cleanPhone, status: 'Failed' });
    }
  }

  // Update campaign status
  const sentCount = logs.filter(l => l.status === 'Sent').length;
  const failedCount = logs.filter(l => l.status === 'Failed').length;
  const skippedCount = logs.filter(l => l.status === 'Skipped').length;

  await context.entities.Campaign.update({
    where: { id: campaign.id },
    data: {
      status: 'Completed',
      completedAt: new Date()
    }
  });

  console.log(`✅ Campaign completed! Sent: ${sentCount}, Failed: ${failedCount}, Skipped: ${skippedCount}`);

  return {
    success: true,
    campaignId: campaign.id,
    sentCount,
    failedCount,
    skippedCount,
    total: csvRows.length
  };
};

/**
 * Compile template with variables
 */
function compileTemplate(templateContent: string, row: any, variables: string[]) {
  let message = templateContent;

  variables.forEach(varName => {
    const placeholder = `{{${varName}}}`;
    const value = row[varName] || '';
    message = message.replace(new RegExp(placeholder, 'g'), value);
  });

  return message;
}

/**
 * Add phone to blacklist
 */
export const addToBlacklist = async (args: any, context: any) => {
  if (!context.user) {
    throw new Error('Not authenticated');
  }

  checkUserApproval(context.user);

  const { phone, reason } = args;
  const cleanPhone = phone.replace(/[^0-9]/g, '');

  return await context.entities.Blacklist.create({
    data: {
      phone: cleanPhone,
      reason: reason || 'Manual addition'
    }
  });
};

/**
 * Remove phone from blacklist
 */
export const removeFromBlacklist = async (args: any, context: any) => {
  if (!context.user) {
    throw new Error('Not authenticated');
  }

  checkUserApproval(context.user);

  const { phone } = args;
  const cleanPhone = phone.replace(/[^0-9]/g, '');

  return await context.entities.Blacklist.delete({
    where: { phone: cleanPhone }
  });
};

/**
 * Logout WhatsApp client (clear session)
 */
export const logoutWhatsApp = async (args: any, context: any) => {
  if (!context.user) {
    throw new Error('Not authenticated');
  }

  checkUserApproval(context.user);

  try {
    console.log('🔓 Logging out WhatsApp client...');

    // Destroy the current client
    await destroyClient();

    // Reinitialize to get a fresh QR code
    await initWhatsApp();

    console.log('✅ WhatsApp client logged out and reinitialized');
    return { success: true, message: 'WhatsApp session cleared. A new QR code will appear shortly.' };
  } catch (error: any) {
    console.error('Error logging out WhatsApp:', error);
    throw new Error('Failed to logout: ' + error.message);
  }
};

/**
 * Get pairing code for phone number
 */
export const getPairingCode = async (args: any, context: any) => {
  if (!context.user) {
    throw new Error('Not authenticated');
  }

  checkUserApproval(context.user);

  const { phoneNumber } = args;

  try {
    // Basic cleaning: Remove '+' or '-' or ' '
    const cleanNumber = phoneNumber.replace(/[^0-9]/g, '');

    const code = await requestPairingCode(cleanNumber);
    return { success: true, code: code };
  } catch (error: any) {
    throw new Error("Failed to get code: " + error.message);
  }
};

// ==================== ADMIN MANAGEMENT ACTIONS ====================

/**
 * Approve user (Admin only)
 */
export const approveUser = async (args: any, context: any) => {
  if (!context.user) {
    throw new Error('Not authenticated');
  }

  checkAdminAccess(context.user);

  const { userId } = args;

  return await context.entities.User.update({
    where: { id: userId },
    data: {
      isApproved: true,
      approvedAt: new Date(),
      approvedBy: context.user.id
    }
  });
};

/**
 * Reject/Remove user approval (Admin only)
 */
export const rejectUser = async (args: any, context: any) => {
  if (!context.user) {
    throw new Error('Not authenticated');
  }

  checkAdminAccess(context.user);

  const { userId } = args;

  return await context.entities.User.update({
    where: { id: userId },
    data: {
      isApproved: false,
      approvedAt: null,
      approvedBy: null
    }
  });
};

/**
 * Delete user (Admin only)
 */
export const deleteUser = async (args: any, context: any) => {
  if (!context.user) {
    throw new Error('Not authenticated');
  }

  checkAdminAccess(context.user);

  const { userId } = args;

  if (userId === context.user.id) {
    throw new Error('Cannot delete your own account');
  }

  return await context.entities.User.delete({
    where: { id: userId }
  });
};
