import {useEffect, useState} from 'react';
import {Link} from 'react-router-dom';
import {Carousel} from '../components/Carousel';
import {
  ClockIcon,
  DeliveryIcon,
  RefundIcon,
  ShieldIcon,
} from '../components/Icons';
import {ProductModal} from '../components/ProductModal';
import {api} from '../lib/api';
import {usePageTitle} from '../lib/usePageTitle';
import type {Good, Showcase} from '../types';

const benefits = [
  {
    icon: DeliveryIcon,
    title: 'Утром заказали, вечером получили',
    text: 'Быстрая доставка по Санкт-Петербургу',
  },
  {
    icon: RefundIcon,
    title: 'С товаром что-то не так?',
    text: 'Вернём деньги без лишних вопросов',
  },
  {
    icon: ShieldIcon,
    title: 'Только оригинальные товары',
    text: 'Работаем с проверенными поставщиками',
  },
  {
    icon: ClockIcon,
    title: 'Работаем 24/7',
    text: 'Оформляйте заказ в удобное время',
  },
];

export function HomePage() {
  usePageTitle('Главная');
  const [showcase, setShowcase] = useState<Showcase | null>(null);
  const [selected, setSelected] = useState<Good | null>(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setError('');
    api
      .showcase(controller.signal)
      .then(setShowcase)
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) {
          setError(
            reason instanceof Error
              ? reason.message
              : 'Не удалось загрузить витрину.',
          );
        }
      });
    return () => controller.abort();
  }, [reloadKey]);

  return (
    <>
      <section className="container hero-section">
        <img
          className="hero-banner"
          src="/assets/banner.webp"
          alt="Суперраспродажа гаджетов в Gadget Hub"
          width="1240"
          height="560"
        />
      </section>

      {error && (
        <section className="container">
          <div className="alert alert-error" role="alert">
            <span>{error}</span>
            <button
              className="button button-secondary button-small"
              type="button"
              onClick={() => setReloadKey((v) => v + 1)}
            >
              Повторить
            </button>
          </div>
        </section>
      )}

      {!showcase && !error && (
        <div className="page-loader" role="status">
          <span className="spinner" /> Загружаем витрину…
        </div>
      )}

      {showcase && (
        <>
          <section className="container home-section">
            <div className="section-heading">
              <div>
                <h1 className="section-title">Хиты продаж</h1>
                <p className="section-description">
                  Тысячи покупателей уже одобрили эти товары. Самые популярные,
                  проверенные и надёжные гаджеты!
                </p>
              </div>
              <Link className="text-link" to="/catalog">
                Весь каталог →
              </Link>
            </div>
            <Carousel
              items={showcase.hits}
              onSelect={setSelected}
              label="Хиты продаж"
            />
          </section>

          <section className="container home-section home-section-new">
            <div className="section-heading">
              <div>
                <h1 className="section-title">Новинки</h1>
                <p className="section-description">
                  Их только произвели — они уже у нас! Все самое новое и свежее
                  на рынке электроники.
                </p>
              </div>
            </div>
            <Carousel
              items={showcase.new}
              onSelect={setSelected}
              label="Новинки"
            />
          </section>
        </>
      )}

      <section className="container home-section">
        <h2 className="section-title">Преимущества</h2>
        <div className="benefits-grid">
          {benefits.map(({icon: Icon, title, text}) => (
            <div className="benefit-card" key={title}>
              <span className="benefit-icon">
                <Icon width={27} height={27} />
              </span>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container home-section contacts-section">
        <div className="contacts-copy">
          <h2 className="section-title">Свяжитесь с нами</h2>
          <p>
            Поможем выбрать гаджет, расскажем о доставке и ответим на вопросы.
          </p>
        </div>
        <div className="contacts-grid">
          <a href="tel:88006783424">
            <span>Телефон</span>
            <strong>8 (800) 678-34-24</strong>
          </a>
          <a href="mailto:gadget@hub.ru">
            <span>Почта</span>
            <strong>gadget@hub.ru</strong>
          </a>
          <div>
            <span>Адрес</span>
            <strong>Санкт-Петербург, ул. Барочная, д. 7, корпус 2</strong>
          </div>
        </div>
      </section>

      <ProductModal good={selected} onClose={() => setSelected(null)} />
    </>
  );
}
