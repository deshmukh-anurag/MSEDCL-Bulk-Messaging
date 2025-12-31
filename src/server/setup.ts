import { initWhatsApp } from './whatsappSetup.js';

/**
 * Server setup function
 * Called once when the Wasp server starts
 */
const setup = async () => {
    console.log('🚀 Running server setup...');
    await initWhatsApp();
    console.log('✅ Server setup complete!');
};

export default setup;
