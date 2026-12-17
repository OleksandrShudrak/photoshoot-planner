const { Router } = require('express');
const locationService = require('../services/locationService');
const { toFormErrors } = require('../services/errors');

const router = Router();

router.get('/', async (req, res) => {
  res.render('locations/list', { items: await locationService.list() });
});

router.get('/new', (req, res) => res.render('locations/form', { form: {} }));

router.post('/', async (req, res) => {
  try {
    await locationService.create(req.body);
  } catch (err) {
    return res.status(422).render('locations/form', { form: req.body, errors: toFormErrors(err) });
  }
  res.redirect('/locations');
});

router.get('/:id/edit', async (req, res) => {
  res.render('locations/form', { form: await locationService.get(req.params.id) });
});

router.post('/:id', async (req, res) => {
  try {
    await locationService.update(req.params.id, req.body);
  } catch (err) {
    const errors = toFormErrors(err);
    return res.status(422).render('locations/form', { form: { ...req.body, id: req.params.id }, errors });
  }
  res.redirect('/locations');
});

router.post('/:id/delete', async (req, res) => {
  try {
    await locationService.remove(req.params.id);
  } catch (err) {
    const errors = toFormErrors(err);
    return res.status(422).render('locations/list', { items: await locationService.list(), errors });
  }
  res.redirect('/locations');
});

module.exports = router;
