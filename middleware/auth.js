const authService = require('../services/authService');
const { ForbiddenError } = require('../services/errors');

// Пускає далі лише з дійсним JWT у cookie
async function requireLogin(req, res, next) {
  const user = await authService.getUserByToken(req.cookies.token);
  if (!user) return res.redirect('/login');
  req.user = user;
  res.locals.user = user;
  res.locals.isAdmin = user.role === 'admin';
  next();
}

function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') throw new ForbiddenError();
  next();
}

module.exports = { requireLogin, requireAdmin };
