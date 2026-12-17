const CrudService = require('./CrudService');
const { Location } = require('../models');

module.exports = new CrudService(Location, {
  fields: ['name', 'address', 'kind'],
  foreignKey: 'locationId',
});
