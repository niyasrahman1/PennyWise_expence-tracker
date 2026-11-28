require('dotenv').config();

const app = require('./app');
const connectDB = require('./config/db');
const { getRuntimeConfig } = require('./config/env');

async function startServer() {
  const config = getRuntimeConfig();
  await connectDB(config.MONGODB_URI);
  const server = app.listen(config.PORT, () => {
    console.info(`Pennywise API listening on port ${config.PORT}`);
  });

  const shutdown = () => {
    server.close(() => {
      process.exit(0);
    });
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

startServer().catch((error) => {
  console.error(`Server startup failed: ${error.message}`);
  process.exitCode = 1;
});