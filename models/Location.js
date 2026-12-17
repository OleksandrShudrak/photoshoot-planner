const { DataTypes } = require('sequelize');
const sequelize = require('./db');
const { maxLength } = require('./validators');

module.exports = sequelize.define('Location', {
  name: {
    type: DataTypes.STRING(120),
    allowNull: false,
    validate: { notNull: { msg: 'Вкажіть назву локації' }, len: maxLength(120) },
  },
  address: { type: DataTypes.STRING(200), validate: { len: maxLength(200) } },
  // studio — одночасно лише одна зйомка, outdoor — без обмежень
  kind: {
    type: DataTypes.ENUM('studio', 'outdoor'),
    allowNull: false,
    validate: {
      notNull: { msg: 'Оберіть тип локації' },
      isIn: { args: [['studio', 'outdoor']], msg: 'Оберіть тип локації' },
    },
  },
}, { tableName: 'locations' });
