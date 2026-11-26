const app = require('../src/app');
const sequelize = require('../src/infrastructure/database');
const { setupAssociations } = require('../src/infrastructure/database/associations');

// Force IPv4 DNS resolution globally
require('dns').setDefaultResultOrder('ipv4first');

let isDbConnected = false;

module.exports = async (req, res) => {
  if (!isDbConnected) {
    try {
      setupAssociations();
      await sequelize.authenticate();
      if (process.env.DB_SYNC === 'true') {
        await sequelize.sync({ alter: true });
      }
      isDbConnected = true;
      console.log('Database connected in serverless function');
    } catch (error) {
      console.error('Database connection error:', error);
    }
  }
  
  // Forward to Express app
  return app(req, res);
};

