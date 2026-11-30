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

// Поддерживает и 'YYYY-MM-DD' (дата поставки), и полный timestamp (created_at).
export function formatDate(value) {
  if (!value) {
    return '—';
  }

  const text = String(value);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);

  if (match) {
    return `${match[3]}.${match[2]}.${match[1]}`;
  }

  // SQLite отдаёт datetime как 'YYYY-MM-DD HH:MM:SS'; Safari плохо парсит пробел.
  const normalized = text.indexOf(' ') !== -1 ? text.replace(' ', 'T') : text;
  const date = new Date(normalized);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date);
}

export function formatMoney(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return '—';
  }

  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    minimumFractionDigits: 2
  }).format(number);
}

export function formatPrice(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return '—';
  }

  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 0
  }).format(number);
}

export function pluralize(count, one, few, many) {
  const number = Math.abs(Number(count) || 0);
  const mod10 = number % 10;
  const mod100 = number % 100;

  if (mod10 === 1 && mod100 !== 11) {
    return one;
  }

  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return few;
  }

  return many;
}
