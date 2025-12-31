import pkg from 'whatsapp-web.js';
const { Client, LocalAuth } = pkg;
import fs from 'fs';
import path from 'path';

let whatsappClient: any = null;
let currentQrCode: string | null = null;
let isClientReady: boolean = false;
let isClientInitializing: boolean = true;
let initializationTimeout: NodeJS.Timeout | null = null;

/**
 * Initialize WhatsApp Client (Singleton)
 * This runs once when the server starts
 */
export const initWhatsApp = async (): Promise<void> => {
  console.log("🐝 Initializing WhatsApp Client...");
  isClientInitializing = true;

  // Set a timeout for initialization (30 seconds)
  initializationTimeout = setTimeout(() => {
    if (isClientInitializing && !isClientReady) {
      console.error('⚠️ WhatsApp initialization timeout! Marking as failed.');
      isClientInitializing = false;
      // Don't set isClientReady to true
    }
  }, 30000);

  whatsappClient = new Client({
    authStrategy: new LocalAuth(), // Saves session so you don't scan QR every time
    puppeteer: {
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
      headless: true // Runs in background
    }
  });

  // QR Code Event - Save QR to send to frontend
  whatsappClient.on('qr', (qr: string) => {
    console.log('📱 QR Code received! Scan with your phone.');
    currentQrCode = qr;
    isClientReady = false;
    isClientInitializing = false; // QR is ready, no longer initializing
    if (initializationTimeout) clearTimeout(initializationTimeout);
  });

  // Ready Event - Client is connected
  whatsappClient.on('ready', () => {
    console.log('✅ WhatsApp Client is Ready!');
    currentQrCode = null;
    isClientReady = true;
    isClientInitializing = false;
    if (initializationTimeout) clearTimeout(initializationTimeout);
  });

  // Authenticated Event - Session loaded
  whatsappClient.on('authenticated', () => {
    console.log('🔐 WhatsApp Client authenticated!');
    // Note: isClientReady will be set to true when 'ready' event fires
  });

  // Disconnected Event
  whatsappClient.on('disconnected', (reason: string) => {
    console.log('❌ WhatsApp Client disconnected:', reason);
    isClientReady = false;
    currentQrCode = null;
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
    }
  }
  
  // Delete session data to force new QR code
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
  currentQrCode = null;
  isClientReady = false;
  isClientInitializing = false;
  if (initializationTimeout) clearTimeout(initializationTimeout);
};

/**
 * Export helpers for Actions/Queries to use
 */
export const getClient = (): any => whatsappClient;
export const getQr = (): string | null => currentQrCode;
export const getStatus = (): boolean => isClientReady;
export const isInitializing = (): boolean => isClientInitializing;
