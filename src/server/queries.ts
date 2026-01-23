import { getStatus, isInitializing, getPairingCodeValue } from './whatsappSetup.js';
import { checkAdminAccess, checkUserApproval } from './auth.js';

/**
 * Get WhatsApp connection status
 */
export const getWhatsAppStatus = async (args: any, context: any) => {
  return {
    isReady: getStatus(),
    isInitializing: isInitializing(),
    pairingCode: getPairingCodeValue()
  };
};

/**
 * Get all templates for the current user
 */
export const getTemplates = async (args: any, context: any) => {
  if (!context.user) {
    throw new Error('Not authenticated');
  }
  
  checkUserApproval(context.user);

  return await context.entities.Template.findMany({
    where: { userId: context.user.id },
    orderBy: { createdAt: 'desc' }
  });
};

/**
 * Get all campaigns for the current user
 */
export const getCampaigns = async (args: any, context: any) => {
  if (!context.user) {
    throw new Error('Not authenticated');
  }
  
  checkUserApproval(context.user);

  return await context.entities.Campaign.findMany({
    where: { userId: context.user.id },
    include: {
      template: true,
      messages: true
    },
    orderBy: { createdAt: 'desc' }
  });
};

/**
 * Get campaign statistics
 */
export const getCampaignStats = async (args: any, context: any) => {
  if (!context.user) {
    throw new Error('Not authenticated');
  }
  
  checkUserApproval(context.user);

  const campaigns = await context.entities.Campaign.findMany({
    where: { userId: context.user.id },
    include: {
      messages: true,
      template: true
    },
    orderBy: { createdAt: 'desc' }
  });

  return campaigns.map((campaign: any) => {
    const messages = campaign.messages;
    const sent = messages.filter((m: any) => m.status === 'Sent').length;
    const failed = messages.filter((m: any) => m.status === 'Failed').length;
    const skipped = messages.filter((m: any) => m.status === 'Skipped').length;

    return {
      id: campaign.id,
      name: campaign.name,
      status: campaign.status,
      templateName: campaign.template.name,
      createdAt: campaign.createdAt,
      completedAt: campaign.completedAt,
      total: messages.length,
      sent,
      failed,
      skipped,
      successRate: messages.length > 0 
        ? ((sent / messages.length) * 100).toFixed(2) 
        : 0
    };
  });
};

/**
 * Get message logs for a campaign
 */
export const getMessageLogs = async (args: any, context: any) => {
  if (!context.user) {
    throw new Error('Not authenticated');
  }
  
  checkUserApproval(context.user);

  const { campaignId } = args;

  // Verify campaign belongs to user
  const campaign = await context.entities.Campaign.findUnique({
    where: { id: campaignId },
    include: { user: true }
  });

  if (!campaign || campaign.userId !== context.user.id) {
    throw new Error('Campaign not found or access denied');
  }

  return await context.entities.MessageLog.findMany({
    where: { campaignId },
    orderBy: { sentAt: 'desc' }
  });
};

/**
 * Check if current user is admin
 */
export const getIsAdmin = async (args: any, context: any) => {
  if (!context.user) {
    return false;
  }
  
  return context.user.role === 'ADMIN';
};

/**
 * Get all pending users (Admin only)
 */
export const getPendingUsers = async (args: any, context: any) => {
  if (!context.user) {
    throw new Error('Not authenticated');
  }
  
  checkAdminAccess(context.user);
  
  return await context.entities.User.findMany({
    where: { 
      isApproved: false,
      isEmailVerified: true // Only show verified emails
    },
    select: {
      id: true,
      email: true,
      createdAt: true,
      isEmailVerified: true
    },
    orderBy: { createdAt: 'desc' }
  });
};

/**
 * Get all users (Admin only)
 */
export const getAllUsers = async (args: any, context: any) => {
  if (!context.user) {
    throw new Error('Not authenticated');
  }
  
  checkAdminAccess(context.user);
  
  return await context.entities.User.findMany({
    select: {
      id: true,
      email: true,
      role: true,
      isApproved: true,
      approvedAt: true,
      createdAt: true,
      isEmailVerified: true
    },
    orderBy: { createdAt: 'desc' }
  });
};
