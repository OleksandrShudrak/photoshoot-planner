const { Op, fn, col } = require('sequelize');
const { sequelize, Client, Photographer, Location, Shoot, StatusChange } = require('../models');
const { FormError, NotFoundError } = require('./errors');
const { SHOOT_TYPES, STATUSES } = require('./shootStatuses');
const { toDateInput, toTimeInput, parseDateTime, addDays } = require('./dates');

const PAGE_SIZE = 25;
const DEFAULT_DUE_DAYS = 14;
const RELATED = ['client', 'photographer', 'location'];

const overdueWhere = () => ({
  dueDate: { [Op.lt]: toDateInput(new Date()) },
  status: { [Op.notIn]: ['delivered', 'cancelled'] },
});

const isOverdue = (shoot) => shoot.dueDate < toDateInput(new Date())
  && !['delivered', 'cancelled'].includes(shoot.status);

// Майбутні — найближчі першими, відзняті — за терміном здачі, решта — нові першими
function orderFor(status) {
  if (['planned', 'confirmed'].includes(status)) return [['startAt', 'ASC']];
  if (['shot', 'editing', 'overdue'].includes(status)) return [['dueDate', 'ASC'], ['id', 'ASC']];
  return [['startAt', 'DESC']];
}

async function list({ status, clientId, photographerId, page }) {
  const filter = {};
  if (clientId) filter.clientId = clientId;
  if (photographerId) filter.photographerId = photographerId;

  const where = { ...filter };
  if (status === 'overdue') Object.assign(where, overdueWhere());
  else if (STATUSES[status]) where.status = status;

  const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);
  const [{ rows, count }, grouped, overdue] = await Promise.all([
    Shoot.findAndCountAll({
      where,
      include: RELATED,
      order: orderFor(status),
      limit: PAGE_SIZE,
      offset: (currentPage - 1) * PAGE_SIZE,
    }),
    Shoot.findAll({
      attributes: ['status', [fn('COUNT', col('id')), 'count']],
      where: filter,
      group: ['status'],
      raw: true,
    }),
    Shoot.count({ where: { ...filter, ...overdueWhere() } }),
  ]);

  const counts = Object.fromEntries(grouped.map((row) => [row.status, Number(row.count)]));
  counts.all = Object.values(counts).reduce((sum, n) => sum + n, 0);
  counts.overdue = overdue;

  return { shoots: rows, counts, page: currentPage, pages: Math.max(1, Math.ceil(count / PAGE_SIZE)) };
}

async function get(id) {
  const shoot = await Shoot.findByPk(id, {
    include: [...RELATED, 'history'],
    order: [[{ model: StatusChange, as: 'history' }, 'id', 'DESC']],
  });
  if (!shoot) throw new NotFoundError();
  return shoot;
}

// Запис із бази -> значення полів форми
function toForm(shoot) {
  return {
    id: shoot.id,
    type: shoot.type,
    clientId: shoot.clientId,
    photographerId: shoot.photographerId,
    locationId: shoot.locationId,
    date: toDateInput(shoot.startAt),
    startTime: toTimeInput(shoot.startAt),
    endTime: toTimeInput(shoot.endAt),
    dueDate: shoot.dueDate,
    price: shoot.price,
    notes: shoot.notes,
  };
}

// Значення полів форми -> дані для бази; кидає FormError, якщо щось не так
function fromForm(form) {
  const errors = {};
  const startAt = parseDateTime(form.date, form.startTime);
  let endAt = parseDateTime(form.date, form.endTime);

  if (!SHOOT_TYPES.includes(form.type)) errors.type = 'Оберіть тип зйомки';
  if (!form.clientId) errors.clientId = 'Оберіть клієнта';
  if (!form.photographerId) errors.photographerId = 'Оберіть фотографа';
  if (!form.locationId) errors.locationId = 'Оберіть локацію';
  if (!parseDateTime(form.date)) errors.date = 'Вкажіть дату';
  else if (!startAt) errors.startTime = 'Вкажіть час початку';
  else if (!endAt) errors.endTime = 'Вкажіть час завершення';

  if (startAt && endAt) {
    // 18:00–01:00 означає, що зйомка закінчується наступного дня
    if (endAt <= startAt) endAt = addDays(endAt, 1);
    const hours = (endAt - startAt) / 3600000;
    if (hours < 0.5) errors.endTime = 'Зйомка має тривати щонайменше 30 хвилин';
    if (hours > 16) errors.endTime = 'Виходить довше 16 годин. Перевірте час завершення';
  }

  let dueDate = form.dueDate;
  if (!dueDate && startAt) dueDate = toDateInput(addDays(startAt, DEFAULT_DUE_DAYS));
  if (dueDate && !parseDateTime(dueDate)) errors.dueDate = 'Перевірте дату';
  else if (startAt && dueDate < form.date) errors.dueDate = 'Дата здачі не може бути раніше зйомки';

  const price = form.price ? Number(form.price) : null;
  if (price !== null && !(price >= 0 && price < 1e8)) errors.price = 'Вкажіть суму числом';

  const notes = String(form.notes ?? '').trim() || null;
  if (notes && notes.length > 2000) errors.notes = 'Не більше 2000 символів';

  if (Object.keys(errors).length) throw new FormError(errors);

  return {
    type: form.type,
    clientId: form.clientId,
    photographerId: form.photographerId,
    locationId: form.locationId,
    startAt, endAt, dueDate, price, notes,
  };
}

// Перевіряє, що фотограф і студія вільні в цей час.
// Рядки фотографа й локації блокуються до кінця транзакції, щоб два
// одночасні запити не забронювали той самий час.
async function assertAvailable(data, shootId, transaction) {
  const photographer = await Photographer.findByPk(data.photographerId, { transaction, lock: true });
  const location = await Location.findByPk(data.locationId, { transaction, lock: true });
  const client = await Client.findByPk(data.clientId, { transaction });

  const errors = {};
  if (!photographer) errors.photographerId = 'Оберіть фотографа';
  if (!location) errors.locationId = 'Оберіть локацію';
  if (!client) errors.clientId = 'Оберіть клієнта';
  if (Object.keys(errors).length) throw new FormError(errors);

  const sameResource = [{ photographerId: photographer.id }];
  if (location.kind === 'studio') sameResource.push({ locationId: location.id });

  const where = {
    status: { [Op.ne]: 'cancelled' },
    startAt: { [Op.lt]: data.endAt },
    endAt: { [Op.gt]: data.startAt },
    [Op.or]: sameResource,
  };
  if (shootId) where.id = { [Op.ne]: shootId };

  for (const other of await Shoot.findAll({ where, include: ['client'], transaction })) {
    const when = `${toTimeInput(other.startAt)}–${toTimeInput(other.endAt)} (${other.client.name})`;
    if (other.photographerId === photographer.id) {
      errors.photographerId = `${photographer.name} має іншу зйомку ${when}`;
    }
    if (location.kind === 'studio' && other.locationId === location.id) {
      errors.locationId = `${location.name}: зайнято ${when}`;
    }
  }
  if (Object.keys(errors).length) throw new FormError(errors);
}

async function lockShoot(id, transaction) {
  const shoot = await Shoot.findByPk(id, { transaction, lock: true });
  if (!shoot) throw new NotFoundError();
  return shoot;
}

function create(form) {
  const data = fromForm(form);
  return sequelize.transaction(async (transaction) => {
    await assertAvailable(data, null, transaction);
    const shoot = await Shoot.create(data, { transaction });
    await StatusChange.create({ shootId: shoot.id, status: shoot.status }, { transaction });
    return shoot;
  });
}

function update(id, form) {
  const data = fromForm(form);
  return sequelize.transaction(async (transaction) => {
    const shoot = await lockShoot(id, transaction);
    if (shoot.status !== 'cancelled') await assertAvailable(data, shoot.id, transaction);
    return shoot.update(data, { transaction });
  });
}

function changeStatus(id, status, comment) {
  return sequelize.transaction(async (transaction) => {
    const shoot = await lockShoot(id, transaction);
    if (!STATUSES[shoot.status].next.some((step) => step.to === status)) {
      throw new FormError({ status: 'Статус зйомки вже змінився. Перевірте його й спробуйте ще раз.' });
    }
    // Поки зйомка була скасована, її час могли зайняти
    if (shoot.status === 'cancelled') await assertAvailable(shoot, shoot.id, transaction);

    await shoot.update({ status }, { transaction });
    await StatusChange.create({
      shootId: shoot.id,
      status,
      comment: String(comment ?? '').trim().slice(0, 300) || null,
    }, { transaction });
  });
}

async function remove(id) {
  const shoot = await get(id);
  await shoot.destroy();
}

module.exports = { list, get, toForm, create, update, changeStatus, remove, isOverdue };
