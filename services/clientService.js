const CrudService = require('./CrudService');
const { Client } = require('../models');

module.exports = new CrudService(Client, {
  fields: ['name', 'phone', 'email', 'notes'],
  foreignKey: 'clientId',
});
