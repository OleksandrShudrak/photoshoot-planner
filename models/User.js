const { DataTypes } = require('sequelize');
const sequelize = require('./db');
const { maxLength } = require('./validators');

module.exports = sequelize.define('User', {
  email: {
    type: DataTypes.STRING(120),
    allowNull: false,
    unique: true,
    validate: {
      notNull: { msg: 'Вкажіть пошту' },
      isEmail: { msg: 'Перевірте адресу пошти' },
      len: maxLength(120),
    },
  },
  // сам пароль не зберігається, лише його bcrypt-хеш
  passwordHash: { type: DataTypes.STRING(60), allowNull: false },
  role: { type: DataTypes.ENUM('admin', 'photographer'), allowNull: false },
}, { tableName: 'users' });
