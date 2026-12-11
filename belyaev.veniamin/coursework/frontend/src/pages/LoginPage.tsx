import {useState} from 'react';
import {Navigate, useNavigate} from 'react-router-dom';
import {useAuth} from '../auth';
import {Modal} from '../components/Modal';
import {ApiError} from '../lib/api';
import {usePageTitle} from '../lib/usePageTitle';

interface FieldErrors {
  username?: string;
  password?: string;
}

export function LoginPage() {
  usePageTitle('Вход');
  const {user, login} = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: FieldErrors = {};
    if (!username.trim()) {
      nextErrors.username = 'Заполните обязательное поле';
    }
    if (!password) {
      nextErrors.password = 'Заполните обязательное поле';
    }
    setErrors(nextErrors);
    setServerError('');
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setBusy(true);
    try {
      await login(username.trim(), password);
      navigate('/', {replace: true});
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 400 && Object.keys(error.fields).length > 0) {
          setErrors({
            username: error.fields.username,
            password: error.fields.password,
          });
        } else {
          setServerError(error.message);
        }
      } else {
        setServerError(
          'Не удалось подключиться к серверу. Проверьте соединение.',
        );
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="container login-section">
      <div className="login-panel">
        <div className="login-copy">
          <p className="eyebrow">Gadget Hub</p>
          <h1>Добро пожаловать!</h1>
          <p className="login-copy-text">
            Войдите, чтобы открыть каталог, собрать корзину и оформить заказ.
          </p>
          <img src="/assets/banner.webp" alt="" width="1240" height="560" />
        </div>

        <form className="login-form" noValidate onSubmit={handleSubmit}>
          <h2>Вход в аккаунт</h2>
          <div className={`form-field ${errors.username ? 'has-error' : ''}`}>
            <label htmlFor="login-username">Логин</label>
            <input
              id="login-username"
              name="username"
              autoComplete="username"
              placeholder="Введите логин"
              value={username}
              onChange={(event) => {
                setUsername(event.target.value);
                if (errors.username) {
                  setErrors((current) => ({...current, username: undefined}));
                }
              }}
              aria-invalid={Boolean(errors.username)}
              aria-describedby={
                errors.username ? 'login-username-error' : undefined
              }
            />
            {errors.username && (
              <p className="field-error" id="login-username-error">
                {errors.username}
              </p>
            )}
          </div>

          <div className={`form-field ${errors.password ? 'has-error' : ''}`}>
            <label htmlFor="login-password">Пароль</label>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Введите пароль"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (errors.password) {
                  setErrors((current) => ({...current, password: undefined}));
                }
              }}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password ? 'login-password-error' : undefined
              }
            />
            {errors.password && (
              <p className="field-error" id="login-password-error">
                {errors.password}
              </p>
            )}
          </div>

          <button
            className="button button-primary button-block"
            type="submit"
            disabled={busy}
          >
            {busy ? 'Входим…' : 'Войти'}
          </button>
          <p className="login-hint">
            Для демонстрации используйте учётные данные из README проекта.
          </p>
        </form>
      </div>

      <Modal
        open={Boolean(serverError)}
        onClose={() => setServerError('')}
        title="Не удалось войти"
      >
        <p className="modal-message">{serverError}</p>
        <button
          className="button button-primary"
          type="button"
          onClick={() => setServerError('')}
        >
          Понятно
        </button>
      </Modal>
    </section>
  );
}
