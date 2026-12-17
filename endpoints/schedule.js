const { Router } = require('express');
const scheduleService = require('../services/scheduleService');
const photographerService = require('../services/photographerService');

const router = Router();

// GET /?date=2026-12-04&photographerId=1 — розклад на тиждень
router.get('/', async (req, res) => {
  const { date } = req.query;
  // Фотограф бачить лише власні зйомки
  const photographerId = req.user.role === 'admin'
    ? req.query.photographerId ?? ''
    : String(req.user.photographerId);
  const [week, photographers] = await Promise.all([
    scheduleService.getWeek({ date, photographerId }),
    photographerService.list(),
  ]);
  res.render('schedule', { week, photographers, photographerId });
});

module.exports = router;
