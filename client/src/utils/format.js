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

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value));

  if (match) {
    return `${match[3]}.${match[2]}.${match[1]}`;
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
