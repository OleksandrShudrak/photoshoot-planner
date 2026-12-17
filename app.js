const path = require('path');
const { port } = require('./config');
const express = require('express');
const cookieParser = require('cookie-parser');
const { initDatabase } = require('./models');
const { NotFoundError, ForbiddenError } = require('./services/errors');
const { requireLogin, requireAdmin } = require('./middleware/auth');
const { STAGES, STATUSES } = require('./services/shootStatuses');
const { isOverdue } = require('./services/shootService');
const dates = require('./services/dates');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'pages'));

// Доступні на кожній сторінці
const money = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 2 });
Object.assign(app.locals, dates, {
  STAGES,
  STATUSES,
  isOverdue,
  formatMoney: (value) => `${money.format(value)} грн`,
  errors: {},
  user: null,
  isAdmin: false,
});

app.use(express.static(path.join(__dirname, 'public')));
for (const font of ['fira-sans', 'fira-sans-condensed']) {
  app.use(`/fonts/${font}`, express.static(path.join(__dirname, 'node_modules/@fontsource', font)));
}
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use((req, res, next) => {
  res.locals.section = req.path.split('/')[1];
  next();
});

app.use('/', require('./endpoints/auth'));

// Усе, що нижче, доступне лише після входу
app.use(requireLogin);
app.use('/', require('./endpoints/schedule'));
app.use('/shoots', require('./endpoints/shoots'));
app.use('/clients', requireAdmin, require('./endpoints/clients'));
app.use('/photographers', requireAdmin, require('./endpoints/photographers'));
app.use('/locations', requireAdmin, require('./endpoints/locations'));
app.use('/users', requireAdmin, require('./endpoints/users'));

app.use(() => { throw new NotFoundError(); });

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  let status = 500;
  if (err instanceof NotFoundError) status = 404;
  if (err instanceof ForbiddenError) status = 403;
  if (status === 500) console.error(err);
  res.status(status).render('error', { status });
});

initDatabase()
  .then(() => app.listen(port, (err) => {
    if (err) {
      console.error(err.code === 'EADDRINUSE' ? `Порт ${port} зайнятий. Можливо, додаток уже запущено.` : err);
      process.exit(1);
    }
    console.log(`Додаток працює: http://localhost:${port}`);
  }))
  .catch((err) => {
    console.error('Не вдалося підключитися до MySQL. Перевірте, що сервер запущено, і налаштування в .env.');
    console.error(err.message || err);
    process.exit(1);
  });
