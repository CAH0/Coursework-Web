import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import { getApiMessage, getFieldErrors } from '../api/errors';
import AuthLayout from '../components/AuthLayout';
import { AlertIcon, EyeIcon, EyeOffIcon, KeyIcon, LockIcon, MailIcon } from '../components/icons';
import Spinner from '../components/Spinner';
import TextField from '../components/TextField';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function Login() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    setFormError('');
  }

  function validate() {
    const next = {};

    if (!values.email.trim()) {
      next.email = 'Введите email.';
    } else if (!EMAIL_PATTERN.test(values.email.trim())) {
      next.email = 'Введите корректный email.';
    }

    if (!values.password) {
      next.password = 'Введите пароль.';
    }

    return next;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const next = validate();
    setErrors(next);

    if (Object.keys(next).length > 0) {
      return;
    }

    setSubmitting(true);
    setFormError('');

    try {
      await login({ email: values.email.trim(), password: values.password });
      showToast('Вы вошли в аккаунт.', { type: 'success' });

      const from =
        location.state && location.state.from ? location.state.from.pathname : '/';
      navigate(from, { replace: true });
    } catch (error) {
      setErrors(getFieldErrors(error));
      setFormError(getApiMessage(error, 'Не удалось войти. Попробуйте ещё раз.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <header className="auth-card__head">
        <span className="auth-card__mark" aria-hidden="true">
          <KeyIcon />
        </span>
        <h2>С возвращением</h2>
        <p>Введите данные, чтобы открыть свой реестр автомобилей.</p>
      </header>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <TextField
          id="email"
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={values.email}
          onChange={handleChange}
          error={errors.email}
          icon={<MailIcon />}
        />

        <TextField
          id="password"
          name="password"
          label="Пароль"
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          placeholder="••••••••"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
          icon={<LockIcon />}
          action={
            <button
              type="button"
              className="field__toggle"
              onClick={() => setShowPassword((current) => !current)}
              aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
            >
              {showPassword ? <EyeOffIcon /> : <EyeIcon />}
            </button>
          }
        />

        {formError && (
          <div className="form-alert" role="alert">
            <span className="form-alert__icon" aria-hidden="true">
              <AlertIcon />
            </span>
            {formError}
          </div>
        )}

        <button type="submit" className="btn btn--primary btn--block" disabled={submitting}>
          {submitting ? (
            <>
              <Spinner />
              <span>Входим…</span>
            </>
          ) : (
            'Войти'
          )}
        </button>
      </form>

      <p className="auth-card__switch">
        Нет аккаунта? <Link to="/register">Зарегистрироваться</Link>
      </p>
    </AuthLayout>
  );
}
