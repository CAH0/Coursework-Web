export function getApiMessage(error, fallback) {
  if (!error) {
    return fallback;
  }

  if (error.code === 'ECONNABORTED' || error.code === 'ECONNREFUSED') {
    return 'Сервер не отвечает. Проверьте, что бэкенд запущен.';
  }

  const message =
    error.response && error.response.data && error.response.data.message;

  return message || fallback;
}

export function getFieldErrors(error) {
  if (!error || !error.response || !error.response.data) {
    return {};
  }

  const errors = error.response.data.errors;

  return errors && typeof errors === 'object' ? errors : {};
}
