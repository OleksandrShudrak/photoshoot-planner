const mysql = require('mysql2/promise');
const { db } = require('../config');
const sequelize = require('./db');
const Client = require('./Client');
const Photographer = require('./Photographer');
const Location = require('./Location');
const Shoot = require('./Shoot');
const StatusChange = require('./StatusChange');
const User = require('./User');

const required = (name) => ({ name, allowNull: false });

Client.hasMany(Shoot, { foreignKey: required('clientId'), onDelete: 'RESTRICT' });
Shoot.belongsTo(Client, { as: 'client', foreignKey: required('clientId'), onDelete: 'RESTRICT' });

Photographer.hasMany(Shoot, { foreignKey: required('photographerId'), onDelete: 'RESTRICT' });
Shoot.belongsTo(Photographer, { as: 'photographer', foreignKey: required('photographerId'), onDelete: 'RESTRICT' });

Location.hasMany(Shoot, { foreignKey: required('locationId'), onDelete: 'RESTRICT' });
Shoot.belongsTo(Location, { as: 'location', foreignKey: required('locationId'), onDelete: 'RESTRICT' });

Shoot.hasMany(StatusChange, { as: 'history', foreignKey: required('shootId'), onDelete: 'CASCADE' });
StatusChange.belongsTo(Shoot, { foreignKey: required('shootId'), onDelete: 'CASCADE' });

// Обліковий запис фотографа зникає разом із фотографом; в адміністратора зв'язку немає
User.belongsTo(Photographer, { as: 'photographer', foreignKey: 'photographerId', onDelete: 'CASCADE' });

// Створює базу і таблиці, якщо їх ще немає.
async function initDatabase() {
  const connection = await mysql.createConnection({
    host: db.host, port: db.port, user: db.user, password: db.password,
  });
  await connection.query('CREATE DATABASE IF NOT EXISTS ?? CHARACTER SET utf8mb4', [db.name]);
  await connection.end();
  await sequelize.sync();
}

module.exports = { sequelize, initDatabase, Client, Photographer, Location, Shoot, StatusChange, User };
