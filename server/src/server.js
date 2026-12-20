require('node:dns').setServers(['1.1.1.1', '1.0.0.1']);
require('dotenv').config();
const env = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');

const startServer = async () => {
  await connectDB(env.MONGODB_URI);
  app.listen(env.PORT, () => {
    console.log(`[SERVER] Listening on port ${env.PORT} (${env.NODE_ENV})`);
  });
};

startServer();