import pkg from 'whatsapp-web.js';
const { Client, LocalAuth } = pkg;
import fs from 'fs';
import path from 'path';

let whatsappClient: any = null;
let isClientReady: boolean = false;
let isClientInitializing: boolean = true;
let initializationTimeout: NodeJS.Timeout | null = null;
let pairingCode: string | null = null; // Store the pairing code received from 'code' event
let pendingPhoneNumber: string | null = null; // Store phone number waiting for pairing

/**
 * Initialize WhatsApp Client with pairing code support
 */
const createClient = (phoneNumber?: string) => {
  const clientConfig: any = {
    authStrategy: new LocalAuth(),
    puppeteer: {
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
      headless: true
    },
    webVersionCache: {
      type: 'remote',
      remotePath: 'https://raw.githubusercontent.com/wppconnect-team/wa-version/main/html/2.2412.54.html',
    }
  };

  // If phoneNumber is provided, add pairWithPhoneNumber config
  if (phoneNumber) {
    console.log(`📱 Configuring client for pairing with phone number: ${phoneNumber}`);
    clientConfig.pairWithPhoneNumber = {
      phoneNumber: phoneNumber
    };
  }

  return new Client(clientConfig);
};

/**
 * Initialize WhatsApp Client (Singleton)
 * This runs once when the server starts
 */
export const initWhatsApp = async (): Promise<void> => {
  // Prevent multiple initializations
  if (whatsappClient) {
    console.log('⚠️ WhatsApp client already exists, skipping initialization');
    return;
  }

  // Force cleanup of session data to resolve pairing issues
  const sessionPath = path.join(process.cwd(), '.wwebjs_auth');
  const cachePath = path.join(process.cwd(), '.wwebjs_cache');
  try {
    if (fs.existsSync(sessionPath)) fs.rmSync(sessionPath, { recursive: true, force: true });
    if (fs.existsSync(cachePath)) fs.rmSync(cachePath, { recursive: true, force: true });
    console.log('🧹 Cleaned up session/cache data for fresh start');
  } catch (error) {
    console.error('⚠️ Failed to clean session data:', error);
  }

  console.log("🐝 Initializing WhatsApp Client...");
  isClientInitializing = true;

  // Set a timeout for initialization (30 seconds)
  initializationTimeout = setTimeout(() => {
    if (isClientInitializing && !isClientReady) {
      console.error('⚠️ WhatsApp initialization timeout! Marking as failed.');
      isClientInitializing = false;
    }
  }, 30000);

  // Create client without phone number initially (for QR code fallback)
  whatsappClient = createClient();

  // Listen for pairing code event
  whatsappClient.on('code', (code: string) => {
    console.log(`🔑 Pairing code received: ${code}`);
    pairingCode = code;
  });

  // Ready Event - Client is connected
  whatsappClient.on('ready', () => {
    console.log('✅ WhatsApp Client is Ready!');
    isClientReady = true;
    isClientInitializing = false;
    if (initializationTimeout) clearTimeout(initializationTimeout);
  });

  // Authenticated Event - Session loaded
  whatsappClient.on('authenticated', () => {
    console.log('🔐 WhatsApp Client authenticated!');
  });

  // Disconnected Event
  whatsappClient.on('disconnected', (reason: string) => {
    console.log('❌ WhatsApp Client disconnected:', reason);
    isClientReady = false;
  });

  // Authentication Failure Event
  whatsappClient.on('auth_failure', (msg: string) => {
    console.error('❌ Authentication failure:', msg);
    isClientReady = false;
    isClientInitializing = false;
    if (initializationTimeout) clearTimeout(initializationTimeout);
  });

  // Loading screen event
  whatsappClient.on('loading_screen', (percent: number, message: string) => {
    console.log(`⏳ Loading WhatsApp: ${percent}% - ${message}`);
  });

  // Message Event - Listen for incoming messages (optional)
  whatsappClient.on('message', async (msg: any) => {
    console.log('📩 Received message:', msg.body);

    // Handle STOP messages for blacklist
    if (msg.body.toUpperCase() === 'STOP') {
      console.log(`🚫 User ${msg.from} requested to opt-out`);
      // You can implement blacklist logic here
    }
  });

  // Initialize the client
  try {
    await whatsappClient.initialize();
  } catch (error: any) {
    console.error('❌ Error initializing WhatsApp client:', error);
    isClientInitializing = false;
    if (initializationTimeout) clearTimeout(initializationTimeout);
    throw error;
  }
};

/**
 * Destroy and recreate the WhatsApp client (for logout)
 */
export const destroyClient = async (): Promise<void> => {
  if (whatsappClient) {
    try {
      await whatsappClient.logout();
      await whatsappClient.destroy();
      console.log('🔥 WhatsApp client destroyed');
    } catch (error: any) {
      console.error('Error destroying client:', error);
      // Force destroy even if logout fails
      try {
        await whatsappClient.destroy();
      } catch (e) {
        console.error('Error force destroying:', e);
      }
    }
  }

  // Delete session data to force new authentication
  try {
    const sessionPath = path.join(process.cwd(), '.wwebjs_auth');
    if (fs.existsSync(sessionPath)) {
      fs.rmSync(sessionPath, { recursive: true, force: true });
      console.log('🗑️ Session data deleted');
    }
  } catch (error: any) {
    console.error('Error deleting session:', error);
  }

  whatsappClient = null;
  isClientReady = false;
  isClientInitializing = false;
  if (initializationTimeout) clearTimeout(initializationTimeout);

  // Small delay to ensure processes are killed
  await new Promise(resolve => setTimeout(resolve, 1000));
};

/**
 * Export helpers for Actions/Queries to use
 */
export const getClient = (): any => whatsappClient;
export const getStatus = (): boolean => isClientReady;
export const isInitializing = (): boolean => isClientInitializing;
export const getPairingCodeValue = (): string | null => pairingCode;

/**
 * Request a pairing code for phone number login
 * This will reinitialize the client with pairWithPhoneNumber config
 */
export const requestPairingCode = async (phoneNumber: string): Promise<string> => {
  // Clean the phone number - remove all non-numeric characters
  const cleanNumber = phoneNumber.replace(/\D/g, '');
  
  if (cleanNumber.length < 10) {
    throw new Error("Phone number too short. Use international format (e.g., 919999999999)");
  }

  console.log(`🔌 Requesting pairing code for ${cleanNumber}...`);
  
  // Destroy existing client if any
  if (whatsappClient) {
    console.log('🔄 Destroying existing client to reinitialize with pairing code...');
    try {
      await whatsappClient.destroy();
    } catch (e) {
      console.log('⚠️ Error destroying client, continuing anyway...');
    }
  }

  // Reset states
  pairingCode = null;
  pendingPhoneNumber = cleanNumber;
  isClientReady = false;
  isClientInitializing = true;

  return new Promise(async (resolve, reject) => {
    try {
      // Create new client with pairWithPhoneNumber config
      whatsappClient = createClient(cleanNumber);

      // Set up timeout for pairing code (30 seconds)
      const pairingTimeout = setTimeout(() => {
        reject(new Error('Pairing code timeout. Please try again.'));
      }, 30000);

      // Listen for the pairing code
      whatsappClient.on('code', (code: string) => {
        console.log(`🔑 Pairing code received: ${code}`);
        pairingCode = code;
        clearTimeout(pairingTimeout);
        resolve(code);
      });

      // Listen for ready event
      whatsappClient.on('ready', () => {
        console.log('✅ WhatsApp Client is Ready after pairing!');
        isClientReady = true;
        isClientInitializing = false;
        pendingPhoneNumber = null;
      });

      // Listen for auth failure
      whatsappClient.on('auth_failure', (msg: string) => {
        console.error('❌ Authentication failure:', msg);
        clearTimeout(pairingTimeout);
        reject(new Error(`Authentication failed: ${msg}`));
      });

      // Initialize the client
      console.log('🚀 Initializing client with pairing code support...');
      await whatsappClient.initialize();
      
    } catch (error: any) {
      console.error("❌ Error setting up pairing code:", error);
      reject(new Error(error.message || "Failed to initialize pairing code"));
    }
  });
};
