import Fastify from 'fastify';
import websocket from '@fastify/websocket';
import cors from '@fastify/cors';
import fastifyStatic from '@fastify/static';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './config.js';
import { ACPWebSocketBridge } from './websocket-bridge.js';
import { SessionManager } from './session-manager.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const fastify = Fastify({
  logger: {
    level: config.logger.level,
  },
});

// Session manager instance
const sessionManager = new SessionManager();

// Register plugins
await fastify.register(cors, config.cors);
await fastify.register(websocket, config.websocket);

// Serve static files in production
if (process.env.NODE_ENV === 'production') {
  await fastify.register(fastifyStatic, {
    root: path.join(__dirname, '../../dist/client'),
    prefix: '/',
  });
}

// Health check endpoint
fastify.get('/api/health', async () => {
  return { status: 'ok', timestamp: Date.now() };
});

// REST API: List sessions with pagination
fastify.get<{
  Querystring: { cwd?: string; offset?: string; limit?: string };
}>('/api/sessions', async (request, reply) => {
  const { cwd, offset, limit } = request.query;

  const allSessions = await sessionManager.listSessions(cwd);

  const offsetNum = offset ? parseInt(offset, 10) : 0;
  const limitNum = limit ? parseInt(limit, 10) : 50;

  const paginatedSessions = allSessions.slice(
    offsetNum,
    offsetNum + limitNum
  );

  return {
    sessions: paginatedSessions,
    total: allSessions.length,
    offset: offsetNum,
    limit: limitNum,
    hasMore: offsetNum + limitNum < allSessions.length,
  };
});

// REST API: Read session
fastify.get<{
  Params: { sessionId: string };
  Querystring: { cwd?: string; offset?: string; limit?: string };
}>('/api/sessions/:sessionId', async (request, reply) => {
  const { sessionId } = request.params;
  const { cwd, offset, limit } = request.query;

  const events = await sessionManager.readSession(
    sessionId,
    cwd,
    offset ? parseInt(offset, 10) : 0,
    limit ? parseInt(limit, 10) : 50
  );

  return { sessionId, events };
});

// WebSocket endpoint for ACP protocol
fastify.register(async function (fastify) {
  fastify.get(
    '/ws',
    { websocket: true },
    (socket, request) => {
      console.log('New WebSocket connection established');

      // Create ACP bridge for this connection
      const bridge = new ACPWebSocketBridge(socket);

      socket.on('close', () => {
        console.log('WebSocket connection closed');
      });
    }
  );
});

// Start server
const start = async () => {
  try {
    await fastify.listen({
      port: config.server.port,
      host: config.server.host,
    });

    console.log(`
┌─────────────────────────────────────────────────┐
│                                                 │
│   Claude Code WebUI Server                     │
│                                                 │
│   WebSocket: ws://localhost:${config.server.port}/ws        │
│   REST API:  http://localhost:${config.server.port}/api     │
│                                                 │
│   Status: Running ✓                             │
│                                                 │
└─────────────────────────────────────────────────┘
    `);

    // Open browser in development mode
    if (process.env.NODE_ENV !== 'production') {
      const open = await import('open');
      await open.default('http://localhost:5173');
    }
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
