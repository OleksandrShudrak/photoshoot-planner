const { Router } = require('express');
const authService = require('../services/authService');
const userService = require('../services/userService');
const { toFormErrors } = require('../services/errors');

const router = Router();

// httpOnly — токен недоступний скриптам на сторінці,
// sameSite — браузер не надсилає його із запитами з чужих сайтів
function setToken(req, res, token) {
  res.cookie('token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: req.secure,
    maxAge: authService.TOKEN_DAYS * 24 * 60 * 60 * 1000,
  });
}

router.get('/login', async (req, res) => {
  if (!await userService.hasUsers()) return res.redirect('/setup');
  res.render('login', { form: {} });
});

router.post('/login', async (req, res) => {
  try {
    setToken(req, res, await authService.login(req.body));
  } catch (err) {
    return res.status(422).render('login', { form: req.body, errors: toFormErrors(err) });
  }
  res.redirect('/');
});

router.post('/logout', (req, res) => {
  res.clearCookie('token');
  res.redirect('/login');
});

// Перший запуск: створення адміністратора. Далі сторінка недоступна.
router.get('/setup', async (req, res) => {
  if (await userService.hasUsers()) return res.redirect('/login');
  res.render('setup', { form: {} });
});

router.post('/setup', async (req, res) => {
  try {
    const user = await userService.createFirstAdmin(req.body);
    setToken(req, res, authService.createToken(user));
  } catch (err) {
    return res.status(422).render('setup', { form: req.body, errors: toFormErrors(err) });
  }
  res.redirect('/');
});

module.exports = router;
