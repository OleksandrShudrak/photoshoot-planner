const CrudService = require('./CrudService');
const { Photographer } = require('../models');

module.exports = new CrudService(Photographer, {
  fields: ['name', 'phone', 'specialization'],
  foreignKey: 'photographerId',
});
