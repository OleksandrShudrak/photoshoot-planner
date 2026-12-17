// Спільні правила перевірки полів для моделей.
const maxLength = (max) => ({ args: [0, max], msg: `Не більше ${max} символів` });

const phone = {
  args: /^\+?[\d\s()-]{7,20}$/,
  msg: 'Вкажіть номер у форматі +380 50 123 45 67',
};

module.exports = { maxLength, phone };
