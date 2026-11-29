import { AUTH_TOKEN_KEY, AUTH_UNAUTHORIZED_EVENT } from '../constants/auth';

export function getToken() {
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY);
  } catch (error) {
    return null;
  }
}

export function saveToken(token) {
  try {
    window.localStorage.setItem(AUTH_TOKEN_KEY, token);
  } catch (error) {
    // localStorage может быть недоступен в приватном режиме браузера.
  }
}

export function clearToken() {
  try {
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch (error) {
    // Игнорируем — токен всё равно будет удалён из состояния.
  }
}

export function notifyUnauthorized() {
  try {
    window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT));
  } catch (error) {
    // На старых браузерах CustomEvent есть; подстраховка на крайний случай.
    window.dispatchEvent(new Event(AUTH_UNAUTHORIZED_EVENT));
  }
}
