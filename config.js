const crypto = require('crypto');
require('dotenv').config();

// Усі дати в додатку показуються і вводяться за цим часовим поясом.
process.env.TZ = process.env.APP_TIMEZONE || 'Europe/Kyiv';

module.exports = {
  port: Number(process.env.PORT) || 3000,
  // Без JWT_SECRET ключ щоразу новий, тож після перезапуску треба входити знову
  jwtSecret: process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex'),
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    name: process.env.DB_NAME || 'photoshoots',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
  },
};
