const { DataTypes } = require('sequelize');
const sequelize = require('./db');

// Історія: коли і в який статус переходила зйомка.
module.exports = sequelize.define('StatusChange', {
  status: { type: DataTypes.STRING(20), allowNull: false },
  comment: { type: DataTypes.STRING(300) },
}, { tableName: 'status_changes', updatedAt: false });
