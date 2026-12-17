const { Router } = require('express');
const shootService = require('../services/shootService');
const clientService = require('../services/clientService');
const photographerService = require('../services/photographerService');
const locationService = require('../services/locationService');
const { SHOOT_TYPES } = require('../services/shootStatuses');
const { NotFoundError, toFormErrors } = require('../services/errors');
const { requireAdmin } = require('../middleware/auth');

const router = Router();

// Фотограф має доступ лише до власних зйомок
async function requireOwnShoot(req, res, next) {
  if (req.user.role !== 'admin') {
    const shoot = await shootService.get(req.params.id);
    if (shoot.photographerId !== req.user.photographerId) throw new NotFoundError();
  }
  next();
}

async function renderForm(res, form, errors = {}) {
  const [clients, photographers, locations] = await Promise.all([
    clientService.list(), photographerService.list(), locationService.list(),
  ]);
  res.render('shoots/form', { form, errors, clients, photographers, locations, types: SHOOT_TYPES });
}

// Список зйомок із фільтрами
router.get('/', async (req, res) => {
  const { status = '', clientId = '', page } = req.query;
  const photographerId = req.user.role === 'admin'
    ? req.query.photographerId ?? ''
    : String(req.user.photographerId);
  const [result, clients, photographers] = await Promise.all([
    shootService.list({ status, clientId, photographerId, page }),
    clientService.list(),
    photographerService.list(),
  ]);
  res.render('shoots/list', { ...result, clients, photographers, filter: { status, clientId, photographerId } });
});

// Нова зйомка
router.get('/new', requireAdmin, (req, res) => renderForm(res, { date: req.query.date }));

router.post('/', requireAdmin, async (req, res) => {
  let shoot;
  try {
    shoot = await shootService.create(req.body);
  } catch (err) {
    const errors = toFormErrors(err);
    return renderForm(res.status(422), req.body, errors);
  }
  res.redirect(`/shoots/${shoot.id}`);
});

// Картка зйомки
router.get('/:id', requireOwnShoot, async (req, res) => {
  res.render('shoots/detail', { shoot: await shootService.get(req.params.id) });
});

// Редагування
router.get('/:id/edit', requireAdmin, async (req, res) => {
  const shoot = await shootService.get(req.params.id);
  await renderForm(res, shootService.toForm(shoot));
});

router.post('/:id', requireAdmin, async (req, res) => {
  try {
    await shootService.update(req.params.id, req.body);
  } catch (err) {
    const errors = toFormErrors(err);
    return renderForm(res.status(422), { ...req.body, id: req.params.id }, errors);
  }
  res.redirect(`/shoots/${req.params.id}`);
});

// Зміна статусу
router.post('/:id/status', requireOwnShoot, async (req, res) => {
  try {
    await shootService.changeStatus(req.params.id, req.body.status, req.body.comment);
  } catch (err) {
    const errors = toFormErrors(err);
    const shoot = await shootService.get(req.params.id);
    return res.status(422).render('shoots/detail', { shoot, errors });
  }
  res.redirect(`/shoots/${req.params.id}`);
});

router.post('/:id/delete', requireAdmin, async (req, res) => {
  await shootService.remove(req.params.id);
  res.redirect('/shoots');
});

module.exports = router;
