const { Op } = require('sequelize');
const { Shoot } = require('../models');
const { toDateInput, parseDateTime, addDays, startOfWeek } = require('./dates');

// Зйомки, що перетинаються в часі, стають поруч окремими колонками
function placeInLanes(blocks) {
  let group = [];
  let groupEnd = 0;
  const finishGroup = () => {
    const lanes = Math.max(0, ...group.map((block) => block.lane + 1));
    group.forEach((block) => { block.lanes = lanes; });
    group = [];
  };

  for (const block of blocks) {
    if (block.start >= groupEnd) finishGroup();
    const busy = group.filter((other) => other.end > block.start).map((other) => other.lane);
    block.lane = 0;
    while (busy.includes(block.lane)) block.lane += 1;
    group.push(block);
    groupEnd = Math.max(groupEnd, block.end);
  }
  finishGroup();
  return blocks;
}

// Розклад на тиждень, до якого належить date
async function getWeek({ date, photographerId }) {
  const monday = startOfWeek(parseDateTime(date) ?? new Date());
  const where = {
    startAt: { [Op.gte]: monday, [Op.lt]: addDays(monday, 7) },
    status: { [Op.ne]: 'cancelled' },
  };
  if (photographerId) where.photographerId = photographerId;

  const shoots = await Shoot.findAll({
    where,
    include: ['client', 'photographer', 'location'],
    order: [['startAt', 'ASC']],
  });

  // start і end — години від півночі; нічна зйомка обрізається на 24:00
  const blocks = shoots.map((shoot) => {
    const start = shoot.startAt.getHours() + shoot.startAt.getMinutes() / 60;
    const end = Math.min(24, start + (shoot.endAt - shoot.startAt) / 3600000);
    return { shoot, start, end, day: toDateInput(shoot.startAt) };
  });

  const today = toDateInput(new Date());
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(monday, i);
    const key = toDateInput(day);
    return {
      date: day,
      key,
      isToday: key === today,
      blocks: placeInLanes(blocks.filter((block) => block.day === key)),
    };
  });

  return {
    days,
    firstHour: Math.min(8, ...blocks.map((block) => Math.floor(block.start))),
    lastHour: Math.max(20, ...blocks.map((block) => Math.ceil(block.end))),
    current: toDateInput(monday),
    previous: toDateInput(addDays(monday, -7)),
    next: toDateInput(addDays(monday, 7)),
    isCurrentWeek: days.some((day) => day.isToday),
  };
}

module.exports = { getWeek };
