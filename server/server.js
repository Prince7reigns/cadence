import mongoose from 'mongoose';
import app from './src/app.js';
import { env } from './src/config/env.js';
import { connectDB } from './src/config/db.js';

async function startServer() {
  await connectDB();

  const server = app.listen(env.PORT, () => {
    console.log(`Cadence API listening on http://localhost:${env.PORT}`);
    console.log(
      `Allowed origins: ${env.ALLOWED_ORIGINS.join(', ')} | Default timezone: ${env.DEFAULT_TIMEZONE}`
    );
  });

  function shutdown(signal) {
    console.log(`${signal} received — closing HTTP server and MongoDB connection...`);
    server.close(async () => {
      try {
        await mongoose.disconnect();
        console.log('Graceful shutdown complete.');
        process.exit(0);
      } catch (err) {
        console.error(`Error during MongoDB disconnect: ${err.message}`);
        process.exit(1);
      }
    });
  }

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error(`Failed to start server: ${err.message}`);
  process.exit(1);
});
