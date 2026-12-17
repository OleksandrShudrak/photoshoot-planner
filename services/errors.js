const { ValidationError } = require('sequelize');

// Помилка у введених даних: { назваПоля: 'повідомлення' }.
class FormError extends Error {
  constructor(errors) {
    super(Object.values(errors).join('; '));
    this.errors = errors;
  }
}

class NotFoundError extends Error {}
class ForbiddenError extends Error {}

// Перетворює помилку збереження на повідомлення для форми.
// Усе, що не стосується введених даних, прокидає далі.
function toFormErrors(err) {
  if (err instanceof FormError) return err.errors;
  if (err instanceof ValidationError) {
    return Object.fromEntries(err.errors.map((item) => [item.path, item.message]));
  }
  throw err;
}

module.exports = { FormError, NotFoundError, ForbiddenError, toFormErrors };
