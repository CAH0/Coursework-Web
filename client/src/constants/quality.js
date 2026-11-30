export const QUALITY_GRADES = ['OEM', 'Original', 'Premium', 'Analog', 'Economy'];

export const QUALITY_DESCRIPTIONS = {
  OEM: 'Заводской оригинал — эталон качества',
  Original: 'Оригинальная деталь от поставщика конвейера',
  Premium: 'Улучшенный аналог с повышенным ресурсом',
  Analog: 'Качественный аналог',
  Economy: 'Бюджетный вариант'
};

export function qualityClass(grade) {
  return `quality-badge quality-badge--${String(grade || '').toLowerCase()}`;
}
