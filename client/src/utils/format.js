import { ROLE_LABELS } from '../constants/roles';

export function getInitials(name) {
  const value = String(name || '').trim();

  if (!value) {
    return '?';
  }

  const parts = value.split(/\s+/);

  if (parts.length >= 2) {
    return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
  }

  return value.slice(0, 2).toUpperCase();
}

export function roleLabel(role) {
  return ROLE_LABELS[role] || role;
}

export function formatDate(value) {
  if (!value) {
    return '—';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date);
}

export function carNoun(count) {
  const n = Number(count) || 0;
  const mod10 = n % 10;
  const mod100 = n % 100;

  if (mod10 === 1 && mod100 !== 11) {
    return 'автомобиль';
  }

  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return 'автомобиля';
  }

  return 'автомобилей';
}

export function pluralizeCars(count) {
  return `${Number(count) || 0} ${carNoun(count)}`;
}
