const { DataTypes } = require('sequelize');
const sequelize = require('./db');
const { maxLength, phone } = require('./validators');

module.exports = sequelize.define('Photographer', {
  name: {
    type: DataTypes.STRING(120),
    allowNull: false,
    validate: { notNull: { msg: "Вкажіть ім'я фотографа" }, len: maxLength(120) },
  },
  phone: {
    type: DataTypes.STRING(20),
    allowNull: false,
    validate: { notNull: { msg: 'Вкажіть телефон' }, is: phone },
  },
  specialization: { type: DataTypes.STRING(120), validate: { len: maxLength(120) } },
}, { tableName: 'photographers' });
