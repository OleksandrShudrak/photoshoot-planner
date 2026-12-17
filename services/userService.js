const bcrypt = require('bcryptjs');
const { UniqueConstraintError } = require('sequelize');
const { User, Photographer } = require('../models');
const { FormError, NotFoundError } = require('./errors');

const hasUsers = async () => (await User.count()) > 0;

const list = () => User.findAll({ include: ['photographer'], order: [['email', 'ASC']] });

async function get(id) {
  const user = await User.findByPk(id);
  if (!user) throw new NotFoundError();
  return user;
}

// access у формі — 'admin' або номер фотографа, якому належить обліковий запис
const toForm = (user) => ({
  id: user.id,
  email: user.email,
  access: user.role === 'admin' ? 'admin' : user.photographerId,
});

async function parseAccess(access) {
  if (access === 'admin') return { role: 'admin', photographerId: null };
  const photographer = access && await Photographer.findByPk(access);
  if (!photographer) throw new FormError({ access: 'Оберіть, хто користуватиметься записом' });
  return { role: 'photographer', photographerId: photographer.id };
}

function hashPassword(password = '') {
  if (password.length < 8) throw new FormError({ password: 'Щонайменше 8 символів' });
  // bcrypt враховує лише перші 72 байти
  if (Buffer.byteLength(password) > 72) throw new FormError({ password: 'Пароль задовгий' });
  return bcrypt.hash(password, 10);
}

async function save(user, data) {
  try {
    return await user.set(data).save();
  } catch (err) {
    if (!(err instanceof UniqueConstraintError)) throw err;
    throw new FormError({ email: 'Користувач із такою поштою вже є' });
  }
}

const cleanEmail = (email) => String(email ?? '').trim().toLowerCase() || null;

async function create(form) {
  return save(User.build(), {
    email: cleanEmail(form.email),
    ...await parseAccess(form.access),
    passwordHash: await hashPassword(form.password),
  });
}

// Перший користувач системи завжди адміністратор
async function createFirstAdmin(form) {
  if (await hasUsers()) throw new NotFoundError();
  return create({ ...form, access: 'admin' });
}

async function update(id, form, currentUser) {
  const user = await get(id);
  const data = { email: cleanEmail(form.email), ...await parseAccess(form.access) };
  if (user.id === currentUser.id && data.role !== 'admin') {
    throw new FormError({ access: 'Не можна забрати права адміністратора в себе' });
  }
  if (form.password) data.passwordHash = await hashPassword(form.password);
  return save(user, data);
}

async function remove(id, currentUser) {
  const user = await get(id);
  if (user.id === currentUser.id) throw new FormError({ form: 'Не можна видалити власний обліковий запис' });
  await user.destroy();
}

module.exports = { hasUsers, list, get, toForm, create, createFirstAdmin, update, remove };
