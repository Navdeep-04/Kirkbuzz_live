import http from 'http';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { initWebSocketHub } from './ws/wsHub.js';
import { startDemoSimulator } from './services/simulatorService.js';

async function bootstrap() {
  await connectDB();
  console.log('[DB] Connected to MongoDB');

  const app = createApp();
  const server = http.createServer(app);

  initWebSocketHub(server);
  startDemoSimulator();

  server.listen(env.port, () => {
    console.log(`[Server] Krikbuzz Live listening on http://localhost:${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error('[Bootstrap Error]', err);
  process.exit(1);
});
