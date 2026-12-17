const { Router } = require('express');
const clientService = require('../services/clientService');
const { toFormErrors } = require('../services/errors');

const router = Router();

router.get('/', async (req, res) => {
  res.render('clients/list', { items: await clientService.list() });
});

router.get('/new', (req, res) => res.render('clients/form', { form: {} }));

router.post('/', async (req, res) => {
  try {
    await clientService.create(req.body);
  } catch (err) {
    return res.status(422).render('clients/form', { form: req.body, errors: toFormErrors(err) });
  }
  res.redirect('/clients');
});

router.get('/:id/edit', async (req, res) => {
  res.render('clients/form', { form: await clientService.get(req.params.id) });
});

router.post('/:id', async (req, res) => {
  try {
    await clientService.update(req.params.id, req.body);
  } catch (err) {
    const errors = toFormErrors(err);
    return res.status(422).render('clients/form', { form: { ...req.body, id: req.params.id }, errors });
  }
  res.redirect('/clients');
});

router.post('/:id/delete', async (req, res) => {
  try {
    await clientService.remove(req.params.id);
  } catch (err) {
    const errors = toFormErrors(err);
    return res.status(422).render('clients/list', { items: await clientService.list(), errors });
  }
  res.redirect('/clients');
});

module.exports = router;
