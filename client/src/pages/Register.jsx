import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { getApiMessage, getFieldErrors } from '../api/errors';
import AuthLayout from '../components/AuthLayout';
import {
  AlertIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  MailIcon,
  UserIcon,
  UserPlusIcon
} from '../components/icons';
import Spinner from '../components/Spinner';
import TextField from '../components/TextField';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_PATTERN = /^[A-Za-zА-Яа-яЁё0-9_.-]{3,24}$/;

export default function Register() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [values, setValues] = useState({ email: '', username: '', password: '' });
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

    if (!values.username.trim()) {
      next.username = 'Введите имя пользователя.';
    } else if (!USERNAME_PATTERN.test(values.username.trim())) {
      next.username = 'От 3 до 24 символов: буквы, цифры, точка, дефис или подчёркивание.';
    }

    if (!values.password) {
      next.password = 'Введите пароль.';
    } else if (values.password.length < 8) {
      next.password = 'Пароль должен содержать минимум 8 символов.';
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
      await register({
        email: values.email.trim(),
        username: values.username.trim(),
        password: values.password
      });
      showToast('Аккаунт создан. Добро пожаловать!', { type: 'success' });
      navigate('/', { replace: true });
    } catch (error) {
      setErrors(getFieldErrors(error));
      setFormError(getApiMessage(error, 'Не удалось создать аккаунт. Попробуйте ещё раз.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <header className="auth-card__head">
        <span className="auth-card__mark" aria-hidden="true">
          <UserPlusIcon />
        </span>
        <h2>Создайте аккаунт</h2>
        <p>Пара минут — и ваш реестр автомобилей под защитой.</p>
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
          id="username"
          name="username"
          label="Имя пользователя"
          type="text"
          autoComplete="username"
          placeholder="ivanov"
          value={values.username}
          onChange={handleChange}
          error={errors.username}
          icon={<UserIcon />}
        />

        <TextField
          id="password"
          name="password"
          label="Пароль"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="Минимум 8 символов"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
          hint="Минимум 8 символов."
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
              <span>Создаём аккаунт…</span>
            </>
          ) : (
            'Зарегистрироваться'
          )}
        </button>
      </form>

      <p className="auth-card__switch">
        Уже есть аккаунт? <Link to="/login">Войти</Link>
      </p>
    </AuthLayout>
  );
}
