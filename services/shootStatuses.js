const SHOOT_TYPES = ['Портретна', 'Весільна', 'Сімейна', 'Предметна', 'Репортажна', 'Fashion'];

// Етапи, які послідовно проходить зйомка
const STAGES = ['planned', 'confirmed', 'shot', 'editing', 'delivered'];

// Назва статусу та дозволені переходи з нього (перший — основна дія)
const STATUSES = {
  planned: {
    label: 'Заплановано',
    next: [
      { to: 'confirmed', action: 'Підтвердити зйомку' },
      { to: 'cancelled', action: 'Скасувати зйомку' },
    ],
  },
  confirmed: {
    label: 'Підтверджено',
    next: [
      { to: 'shot', action: 'Позначити відзнятою' },
      { to: 'planned', action: 'Повернути в заплановані' },
      { to: 'cancelled', action: 'Скасувати зйомку' },
    ],
  },
  shot: {
    label: 'Відзнято',
    next: [
      { to: 'editing', action: 'Почати обробку' },
      { to: 'confirmed', action: 'Повернути в підтверджені' },
    ],
  },
  editing: {
    label: 'Обробка',
    next: [
      { to: 'delivered', action: 'Передано клієнту' },
      { to: 'shot', action: 'Повернути у відзняті' },
    ],
  },
  delivered: {
    label: 'Передано',
    next: [{ to: 'editing', action: 'Повернути в обробку' }],
  },
  cancelled: {
    label: 'Скасовано',
    next: [{ to: 'planned', action: 'Відновити зйомку' }],
  },
};

module.exports = { SHOOT_TYPES, STAGES, STATUSES };
