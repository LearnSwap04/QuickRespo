import { connectDB } from './config/db';
import { env } from './config/env';
import { createApp } from './app';

async function start(): Promise<void> {
  await connectDB();
  const app = createApp();

  app.listen(env.port, () => {
    console.log(`[Server] QuickRespo API listening on http://localhost:${env.port}`);
  });
}

start().catch((err) => {
  console.error('[Startup] Failed to start server:', err);
  process.exit(1);
});
