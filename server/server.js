import app from './src/app.js';
import { env } from './src/config/env.js';
import { connectDB } from './src/config/db.js';

async function startServer() {
  await connectDB();

  app.listen(env.PORT, () => {
    console.log(`Cadence API listening on http://localhost:${env.PORT}`);
    console.log(`Allowed origin: ${env.CLIENT_URL} | Default timezone: ${env.DEFAULT_TIMEZONE}`);
  });
}

startServer().catch((err) => {
  console.error(`Failed to start server: ${err.message}`);
  process.exit(1);
});
