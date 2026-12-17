const { Sequelize } = require('sequelize');
const { db } = require('../config');

module.exports = new Sequelize(db.name, db.user, db.password, {
  host: db.host,
  port: db.port,
  dialect: 'mysql',
  logging: false,
  define: { charset: 'utf8mb4' },
});
