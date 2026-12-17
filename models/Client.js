const { DataTypes } = require('sequelize');
const sequelize = require('./db');
const { maxLength, phone } = require('./validators');

module.exports = sequelize.define('Client', {
  name: {
    type: DataTypes.STRING(120),
    allowNull: false,
    validate: { notNull: { msg: "Вкажіть ім'я клієнта" }, len: maxLength(120) },
  },
  phone: {
    type: DataTypes.STRING(20),
    allowNull: false,
    validate: { notNull: { msg: 'Вкажіть телефон' }, is: phone },
  },
  email: {
    type: DataTypes.STRING(120),
    validate: { isEmail: { msg: 'Перевірте адресу пошти' }, len: maxLength(120) },
  },
  notes: { type: DataTypes.TEXT, validate: { len: maxLength(2000) } },
}, { tableName: 'clients' });
