// Наповнює порожню базу демонстраційними даними: npm run seed
require('./config');
const { sequelize, initDatabase, Client } = require('./models');
const clientService = require('./services/clientService');
const photographerService = require('./services/photographerService');
const locationService = require('./services/locationService');
const shootService = require('./services/shootService');
const { STAGES } = require('./services/shootStatuses');
const { addDays, startOfWeek, toDateInput } = require('./services/dates');

async function seed() {
  await initDatabase();
  if (await Client.count()) {
    console.log('У базі вже є дані, нічого не змінено.');
    return;
  }

  const clients = [];
  for (const [name, email] of [
    ['Олена Коваль', 'olena@example.com'],
    ['Андрій Мельник', 'andrii@example.com'],
    ['Кав\'ярня «Зерно»', 'zerno@example.com'],
    ['Марія Шевчук', null],
    ['Родина Бондаренків', null],
  ]) {
    clients.push(await clientService.create({ name, email, phone: `+380 50 000 00 0${clients.length + 1}` }));
  }

  const photographers = [];
  for (const [name, specialization] of [
    ['Ірина Лисенко', 'Портрети, сімейні зйомки'],
    ['Тарас Гончар', 'Весілля, репортаж'],
    ['Софія Кравець', 'Предметна зйомка'],
  ]) {
    photographers.push(await photographerService.create({
      name, specialization, phone: `+380 67 000 00 0${photographers.length + 1}`,
    }));
  }

  const studio = await locationService.create({ name: 'Студія, зал 1', address: 'вул. Прикладна, 1', kind: 'studio' });
  const park = await locationService.create({ name: 'Міський парк', kind: 'outdoor' });
  const onSite = await locationService.create({ name: 'Виїзд до клієнта', kind: 'outdoor' });

  // [день від понеділка цього тижня, початок, кінець, тип, клієнт, фотограф, локація, етап]
  const monday = startOfWeek(new Date());
  for (const [day, startTime, endTime, type, client, photographer, location, stage] of [
    [-20, '12:00', '14:00', 'Сімейна', 4, 0, park, 'editing'],
    [-9, '10:00', '20:00', 'Весільна', 1, 1, onSite, 'delivered'],
    [-4, '15:00', '17:00', 'Портретна', 3, 0, studio, 'editing'],
    [0, '10:00', '12:00', 'Портретна', 0, 0, studio, 'shot'],
    [1, '09:00', '13:00', 'Предметна', 2, 2, onSite, 'editing'],
    [2, '14:00', '16:00', 'Сімейна', 4, 0, park, 'confirmed'],
    [2, '15:00', '18:00', 'Репортажна', 2, 1, onSite, 'planned'],
    [4, '11:00', '12:30', 'Fashion', 3, 0, studio, 'confirmed'],
    [4, '13:00', '17:00', 'Предметна', 2, 2, studio, 'planned'],
    [5, '10:00', '19:00', 'Весільна', 1, 1, onSite, 'confirmed'],
    [8, '16:00', '18:00', 'Портретна', 0, 0, studio, 'planned'],
  ]) {
    const shoot = await shootService.create({
      type,
      clientId: clients[client].id,
      photographerId: photographers[photographer].id,
      locationId: location.id,
      date: toDateInput(addDays(monday, day)),
      startTime,
      endTime,
      price: type === 'Весільна' ? 18000 : 3500,
    });
    for (const status of STAGES.slice(1, STAGES.indexOf(stage) + 1)) {
      await shootService.changeStatus(shoot.id, status);
    }
  }
  console.log('Демонстраційні дані додано.');
}

seed()
  .catch((err) => { console.error(err); process.exitCode = 1; })
  .finally(() => sequelize.close());
