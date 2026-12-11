import {Link} from 'react-router-dom';
import {usePageTitle} from '../lib/usePageTitle';

export function NotFoundPage() {
  usePageTitle('Страница не найдена');
  return (
    <section className="container not-found">
      <span className="not-found-code">404</span>
      <h1>Такой страницы нет</h1>
      <p>Возможно, ссылка устарела или в адресе есть опечатка.</p>
      <div className="cart-empty-actions">
        <Link className="button button-primary" to="/">
          На главную
        </Link>
        <Link className="button button-secondary" to="/catalog">
          В каталог
        </Link>
      </div>
    </section>
  );
}
