const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { jwtSecret } = require('../config');
const { User } = require('../models');
const { FormError } = require('./errors');

const TOKEN_DAYS = 7;

const createToken = (user) => jwt.sign({ userId: user.id }, jwtSecret, { expiresIn: `${TOKEN_DAYS}d` });

// Перевіряє пошту й пароль, повертає JWT
async function login({ email, password }) {
  const user = await User.findOne({ where: { email: String(email ?? '').trim() } });
  if (!user || !await bcrypt.compare(String(password ?? ''), user.passwordHash)) {
    throw new FormError({ form: 'Неправильна пошта або пароль' });
  }
  return createToken(user);
}

// Повертає користувача за JWT або null, якщо токен підроблений чи прострочений.
// Користувач щоразу читається з бази, тому видалений одразу втрачає доступ.
async function getUserByToken(token) {
  try {
    const { userId } = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
    return await User.findByPk(userId);
  } catch (err) {
    if (err instanceof jwt.JsonWebTokenError) return null;
    throw err;
  }
}

module.exports = { TOKEN_DAYS, createToken, login, getUserByToken };
