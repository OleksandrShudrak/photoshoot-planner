const { Router } = require('express');
const userService = require('../services/userService');
const photographerService = require('../services/photographerService');
const { toFormErrors } = require('../services/errors');

const router = Router();

async function renderForm(res, form, errors = {}) {
  res.render('users/form', { form, errors, photographers: await photographerService.list() });
}

router.get('/', async (req, res) => {
  res.render('users/list', { items: await userService.list() });
});

router.get('/new', (req, res) => renderForm(res, {}));

router.post('/', async (req, res) => {
  try {
    await userService.create(req.body);
  } catch (err) {
    const errors = toFormErrors(err);
    return renderForm(res.status(422), req.body, errors);
  }
  res.redirect('/users');
});

router.get('/:id/edit', async (req, res) => {
  await renderForm(res, userService.toForm(await userService.get(req.params.id)));
});

router.post('/:id', async (req, res) => {
  try {
    await userService.update(req.params.id, req.body, req.user);
  } catch (err) {
    const errors = toFormErrors(err);
    return renderForm(res.status(422), { ...req.body, id: req.params.id }, errors);
  }
  res.redirect('/users');
});

router.post('/:id/delete', async (req, res) => {
  try {
    await userService.remove(req.params.id, req.user);
  } catch (err) {
    const errors = toFormErrors(err);
    return res.status(422).render('users/list', { items: await userService.list(), errors });
  }
  res.redirect('/users');
});

module.exports = router;
