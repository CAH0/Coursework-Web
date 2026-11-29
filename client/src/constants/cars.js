// Поля автомобиля вынесены в константы, чтобы после утверждения схемы БД
// было достаточно поправить один файл — вёрстка списка перестроится сама.
export const CAR_FIELDS = [
  { key: 'brand', label: 'Марка' },
  { key: 'model', label: 'Модель' },
  { key: 'year', label: 'Год выпуска' }
];

export function getCarTitle(car) {
  if (!car) {
    return 'Автомобиль';
  }

  const parts = [];
  if (car.brand) {
    parts.push(car.brand);
  }
  if (car.model) {
    parts.push(car.model);
  }

  return parts.length > 0 ? parts.join(' ') : `Автомобиль #${car.id}`;
}

export function formatCarField(car, field) {
  const value = car ? car[field.key] : null;

  if (value === null || value === undefined || value === '') {
    return '—';
  }

  return String(value);
}
