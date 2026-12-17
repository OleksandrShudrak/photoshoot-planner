const { Router } = require('express');
const photographerService = require('../services/photographerService');
const { toFormErrors } = require('../services/errors');

const router = Router();

router.get('/', async (req, res) => {
  res.render('photographers/list', { items: await photographerService.list() });
});

router.get('/new', (req, res) => res.render('photographers/form', { form: {} }));

router.post('/', async (req, res) => {
  try {
    await photographerService.create(req.body);
  } catch (err) {
    return res.status(422).render('photographers/form', { form: req.body, errors: toFormErrors(err) });
  }
  res.redirect('/photographers');
});

router.get('/:id/edit', async (req, res) => {
  res.render('photographers/form', { form: await photographerService.get(req.params.id) });
});

router.post('/:id', async (req, res) => {
  try {
    await photographerService.update(req.params.id, req.body);
  } catch (err) {
    const errors = toFormErrors(err);
    return res.status(422).render('photographers/form', { form: { ...req.body, id: req.params.id }, errors });
  }
  res.redirect('/photographers');
});

router.post('/:id/delete', async (req, res) => {
  try {
    await photographerService.remove(req.params.id);
  } catch (err) {
    const errors = toFormErrors(err);
    return res.status(422).render('photographers/list', { items: await photographerService.list(), errors });
  }
  res.redirect('/photographers');
});

module.exports = router;
