const { DataTypes } = require('sequelize');
const sequelize = require('./db');

module.exports = sequelize.define('Shoot', {
  type: { type: DataTypes.STRING(40), allowNull: false },
  startAt: { type: DataTypes.DATE, allowNull: false },
  endAt: { type: DataTypes.DATE, allowNull: false },
  // до якої дати треба передати готові фото клієнту
  dueDate: { type: DataTypes.DATEONLY, allowNull: false },
  status: {
    type: DataTypes.ENUM('planned', 'confirmed', 'shot', 'editing', 'delivered', 'cancelled'),
    allowNull: false,
    defaultValue: 'planned',
  },
  price: { type: DataTypes.DECIMAL(10, 2) },
  notes: { type: DataTypes.TEXT },
}, {
  tableName: 'shoots',
  indexes: [{ fields: ['startAt'] }, { fields: ['status'] }],
});
