import os from 'os';
import path from 'path';

export const config = {
  // Server configuration
  server: {
    port: parseInt(process.env.PORT || '3737', 10),
    host: process.env.HOST || '0.0.0.0',
  },

  // Claude Code configuration
  claudeCode: {
    configDir: path.join(os.homedir(), '.claude'),
    projectsDir: path.join(os.homedir(), '.claude', 'projects'),
    settingsFile: path.join(os.homedir(), '.claude', 'settings.json'),
  },

  // CORS configuration
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    credentials: true,
  },

  // WebSocket configuration
  websocket: {
    perMessageDeflate: false, // Disable compression for lower latency
  },

  // Logging
  logger: {
    level: process.env.LOG_LEVEL || 'info',
  },
};
