import {useEffect, useState} from 'react';
import {Link, useParams} from 'react-router-dom';
import {ChevronLeft} from '../components/Icons';
import {ApiError, api} from '../lib/api';
import {formatDate, formatPrice, itemCountLabel} from '../lib/format';
import {usePageTitle} from '../lib/usePageTitle';
import type {Order} from '../types';

function deliveryLabel(value: Order['delivery']): string {
  return value === 'delivery' ? 'Доставка' : 'Самовывоз';
}

function paymentLabel(value: Order['payment']): string {
  return value === 'card' ? 'По карте' : 'Наличными';
}

export function OrderDetailPage() {
  const {number: rawNumber} = useParams();
  const number = Number(rawNumber);
  const validNumber = Number.isSafeInteger(number) && number > 0;
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<'not_found' | 'request' | ''>('');
  const [reloadKey, setReloadKey] = useState(0);

  usePageTitle(order ? `Заказ № ${order.number}` : 'Заказ');

  useEffect(() => {
    if (!validNumber) {
      setOrder(null);
      setError('not_found');
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setOrder(null);
    setError('');
    setLoading(true);
    api.orders
      .get(number, controller.signal)
      .then((loaded) => {
        if (!controller.signal.aborted) {
          setOrder(loaded);
        }
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        if (reason instanceof ApiError && reason.status === 404) {
          setError('not_found');
        } else {
          setError('request');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [number, validNumber, reloadKey]);

  if (loading) {
    return (
      <section className="container order-page">
        <div className="page-loader" role="status">
          <span className="spinner" /> Загружаем заказ…
        </div>
      </section>
    );
  }

  if (!order) {
    return (
      <section className="container order-page">
        <Link className="back-link" to="/cart?tab=history">
          <ChevronLeft width={17} height={17} /> История заказов
        </Link>
        <div className="order-missing">
          <h1>
            {error === 'not_found'
              ? 'Заказ не найден'
              : 'Не удалось загрузить заказ'}
          </h1>
          <p>
            {error === 'not_found'
              ? 'Возможно, ссылка устарела или заказ принадлежит другому пользователю.'
              : 'Проверьте подключение к сети и попробуйте ещё раз.'}
          </p>
          {error === 'request' ? (
            <button
              className="button button-primary"
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
            >
              Повторить
            </button>
          ) : (
            <Link className="button button-primary" to="/cart?tab=history">
              К истории заказов
            </Link>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="container order-page">
      <Link className="back-link" to="/cart?tab=history">
        <ChevronLeft width={17} height={17} /> История заказов
      </Link>

      <div className="order-heading">
        <div>
          <span className="order-kicker">Заказ</span>
          <h1 className="page-title">№ {order.number}</h1>
        </div>
        <span className="order-date">от {formatDate(order.createdAt)}</span>
      </div>

      <div className="order-detail-layout">
        <section
          className="order-detail-card"
          aria-labelledby="order-items-title"
        >
          <h2 id="order-items-title">Состав заказа</h2>
          <div className="order-detail-items">
            {order.items.map((item, index) => (
              <article
                className="order-detail-item"
                key={`${item.goodId}-${index}`}
              >
                <img src={item.imageUrl} alt="" />
                <div>
                  <h3>{item.name}</h3>
                  <p className="order-detail-meta">
                    {formatPrice(item.price)} × {item.quantity}
                  </p>
                </div>
                <strong className="order-detail-line">
                  {formatPrice(item.lineTotal)}
                </strong>
              </article>
            ))}
          </div>
          <div className="order-detail-summary">
            <span>{itemCountLabel(order.itemCount)}</span>
            <strong>{formatPrice(order.total)}</strong>
          </div>
        </section>

        <aside className="order-detail-side">
          <section
            className="order-detail-card"
            aria-labelledby="order-delivery-title"
          >
            <h2 id="order-delivery-title">Получение</h2>
            <dl className="order-info">
              <div>
                <dt>Способ</dt>
                <dd>{deliveryLabel(order.delivery)}</dd>
              </div>
              {order.address && (
                <div>
                  <dt>Адрес</dt>
                  <dd>{order.address}</dd>
                </div>
              )}
              <div>
                <dt>Телефон</dt>
                <dd>{order.phone}</dd>
              </div>
              {order.email && (
                <div>
                  <dt>E-mail</dt>
                  <dd>{order.email}</dd>
                </div>
              )}
            </dl>
          </section>

          <section
            className="order-detail-card"
            aria-labelledby="order-payment-title"
          >
            <h2 id="order-payment-title">Оплата</h2>
            <dl className="order-info">
              <div>
                <dt>Способ</dt>
                <dd>{paymentLabel(order.payment)}</dd>
              </div>
              <div>
                <dt>Упаковка</dt>
                <dd>{order.packaging ? 'Нужна' : 'Не нужна'}</dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>
    </section>
  );
}
