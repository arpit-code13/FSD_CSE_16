const config = require('./config');
const connectDB = require('./config/db');

(async () => {
  try {
    config.validate();
    await connectDB(config.mongoUri);
    const app = require('./app');
    app.listen(config.port, () => console.log(`PeoplePulse API listening on port ${config.port} (${config.env}, timezone ${config.timezone})`));
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
})();

process.on('unhandledRejection', (err) => { console.error('Unhandled rejection:', err); });
