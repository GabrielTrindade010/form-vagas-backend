const { Sequelize } = require('sequelize');
require('mysql2'); // Explicitly required for Vercel bundling
require('dotenv').config();

const dbPort = parseInt(process.env.DB_PORT, 10) || 4000;
const isSSL = process.env.DB_SSL === 'false' ? false : {
  require: true,
  rejectUnauthorized: false
};

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASS,
  {
    host: process.env.DB_HOST,
    dialect: 'mysql',
    logging: false,
    port: dbPort,
    dialectOptions: isSSL ? { ssl: isSSL } : {},
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
  }
);

module.exports = sequelize;
