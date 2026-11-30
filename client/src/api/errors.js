export function getApiMessage(error, fallback) {
  if (!error) {
    return fallback;
  }

  if (error.code === 'ECONNABORTED' || error.code === 'ECONNREFUSED') {
    return 'Сервер не отвечает. Проверьте, что бэкенд запущен.';
  }

  const data = error.response && error.response.data;

  if (data) {
    if (typeof data.error === 'string') {
      return data.error;
    }
    if (typeof data.message === 'string') {
      return data.message;
    }
  }

  return fallback;
}

export function getFieldErrors(error) {
  if (!error || !error.response || !error.response.data) {
    return {};
  }

  const errors = error.response.data.errors;

  return errors && typeof errors === 'object' ? errors : {};
}
