const { ForeignKeyConstraintError } = require('sequelize');
const { sequelize } = require('../models');
const { FormError, NotFoundError } = require('./errors');

// Спільна логіка довідників: клієнти, фотографи, локації.
class CrudService {
  constructor(Model, { fields, foreignKey }) {
    this.Model = Model;
    this.fields = fields;
    this.foreignKey = foreignKey;
  }

  // Список за алфавітом; shootCount — скільки зйомок пов'язано із записом
  list() {
    const shootCount = sequelize.literal(
      `(SELECT COUNT(*) FROM shoots WHERE shoots.${this.foreignKey} = ${this.Model.name}.id)`,
    );
    return this.Model.findAll({
      attributes: { include: [[shootCount, 'shootCount']] },
      order: [['name', 'ASC']],
    });
  }

  async get(id) {
    const item = await this.Model.findByPk(id);
    if (!item) throw new NotFoundError();
    return item;
  }

  create(form) {
    return this.Model.create(this.clean(form));
  }

  async update(id, form) {
    const item = await this.get(id);
    return item.update(this.clean(form));
  }

  async remove(id) {
    const item = await this.get(id);
    try {
      await item.destroy();
    } catch (err) {
      if (!(err instanceof ForeignKeyConstraintError)) throw err;
      throw new FormError({
        form: `«${item.name}» не можна видалити, бо є пов'язані зйомки. Спочатку видаліть їх або змініть.`,
      });
    }
  }

  // Бере з форми лише відомі поля, порожні рядки замінює на null
  clean(form) {
    return Object.fromEntries(
      this.fields.map((field) => [field, String(form[field] ?? '').trim() || null]),
    );
  }
}

module.exports = CrudService;
