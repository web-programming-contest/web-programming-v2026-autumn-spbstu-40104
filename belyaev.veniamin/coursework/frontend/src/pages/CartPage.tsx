import {useEffect, useMemo, useRef, useState} from 'react';
import {useAuth} from '../auth';
import {Link, useSearchParams} from 'react-router-dom';
import {useCart} from '../cart';
import {CheckIcon, TrashIcon} from '../components/Icons';
import {Modal} from '../components/Modal';
import {QuantityControl} from '../components/QuantityControl';
import {ApiError, api} from '../lib/api';
import {
  classNames,
  formatDate,
  formatPrice,
  itemCountLabel,
} from '../lib/format';
import {validateEmail, validatePhone} from '../lib/validation';
import {
  clearPendingOrder,
  loadPendingOrder,
  savePendingOrder,
  type PendingOrder,
} from '../lib/pendingOrder';
import {usePageTitle} from '../lib/usePageTitle';
import type {CheckoutPayload, Good, Order} from '../types';

type Tab = 'cart' | 'history';

interface CheckoutForm {
  phone: string;
  email: string;
  delivery: 'pickup' | 'delivery';
  address: string;
  payment: '' | 'card' | 'cash';
  packaging: boolean;
}

interface DeleteRequest {
  ids: number[];
  productName?: string;
}

const initialForm: CheckoutForm = {
  phone: '',
  email: '',
  delivery: 'pickup',
  address: '',
  payment: '',
  packaging: false,
};

function createIdempotencyKey(): string {
  if (typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `order-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function validateForm(form: CheckoutForm): Record<string, string> {
  const fields: Record<string, string> = {};
  const phoneError = validatePhone(form.phone);
  const emailError = validateEmail(form.email);
  if (phoneError) {
    fields.phone = phoneError;
  }
  if (emailError) {
    fields.email = emailError;
  }
  if (form.delivery === 'delivery' && !form.address.trim()) {
    fields.address = 'Заполните обязательное поле';
  }
  if (!form.payment) {
    fields.payment = 'Выберите способ оплаты';
  }
  return fields;
}

export function CartPage() {
  usePageTitle('Корзина');
  const {user} = useAuth();
  const {items, setQuantity, removeMany, removePurchased} = useCart();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab: Tab = searchParams.get('tab') === 'history' ? 'history' : 'cart';
  const [goods, setGoods] = useState<Record<number, Good>>({});
  const [goodsLoading, setGoodsLoading] = useState(false);
  const [goodsError, setGoodsError] = useState('');
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [deleteRequest, setDeleteRequest] = useState<DeleteRequest | null>(
    null,
  );
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const [form, setForm] = useState<CheckoutForm>(initialForm);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [successOrder, setSuccessOrder] = useState<Order | null>(null);
  const [serverError, setServerError] = useState('');
  const [pending, setPending] = useState<PendingOrder | null>(() =>
    user ? loadPendingOrder(user.id) : null,
  );
  const submittingRef = useRef(false);

  function setTab(next: Tab) {
    const params = new URLSearchParams(searchParams);
    if (next === 'history') {
      params.set('tab', 'history');
    } else {
      params.delete('tab');
    }
    setSearchParams(params, {replace: true});
  }

  const ids = useMemo(
    () =>
      Object.keys(items)
        .map(Number)
        .filter((id) => id > 0)
        .sort((a, b) => a - b),
    [items],
  );
  useEffect(() => {
    setPending(user ? loadPendingOrder(user.id) : null);
  }, [user]);

  useEffect(() => {
    if (ids.length === 0) {
      setGoods({});
      setGoodsLoading(false);
      setGoodsError('');
      return;
    }
    let active = true;
    setGoodsLoading(true);
    setGoodsError('');
    Promise.allSettled(ids.map((id) => api.goods.get(id))).then((results) => {
      if (!active) {
        return;
      }
      const next: Record<number, Good> = {};
      const missing: number[] = [];
      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          next[ids[index]] = result.value;
        } else if (
          result.reason instanceof ApiError &&
          result.reason.status === 404
        ) {
          missing.push(ids[index]);
        }
      });
      setGoods(next);
      setGoodsLoading(false);
      if (
        results.some(
          (result) =>
            result.status === 'rejected' &&
            !(
              result.reason instanceof ApiError && result.reason.status === 404
            ),
        )
      ) {
        setGoodsError('Не удалось загрузить часть товаров. Обновите страницу.');
      }
      if (missing.length > 0) {
        removeMany(missing);
      }
    });
    return () => {
      active = false;
    };
  }, [ids, removeMany]);

  useEffect(() => {
    setSelected(
      (current) => new Set([...current].filter((id) => ids.includes(id))),
    );
  }, [ids]);

  useEffect(() => {
    if (tab !== 'history') {
      return;
    }
    const controller = new AbortController();
    setOrdersLoading(true);
    setOrdersError('');
    api.orders
      .list(controller.signal)
      .then(setOrders)
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) {
          setOrdersError(
            reason instanceof Error
              ? reason.message
              : 'Не удалось загрузить историю.',
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setOrdersLoading(false);
        }
      });
    return () => controller.abort();
  }, [tab, successOrder]);

  const cartGoods = ids
    .map((id) => goods[id])
    .filter((good): good is Good => Boolean(good));
  const total = cartGoods.reduce(
    (sum, good) => sum + good.price * items[good.id],
    0,
  );
  const allSelected = ids.length > 0 && selected.size === ids.length;

  function toggleSelected(id: number) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function confirmDelete() {
    if (!deleteRequest) {
      return;
    }
    removeMany(deleteRequest.ids);
    setSelected((current) => {
      const next = new Set(current);
      for (const id of deleteRequest.ids) {
        next.delete(id);
      }
      return next;
    });
    setDeleteRequest(null);
  }

  function setFormField<K extends keyof CheckoutForm>(
    key: K,
    value: CheckoutForm[K],
  ) {
    setForm((current) => ({...current, [key]: value}));
    if (fieldErrors[key]) {
      setFieldErrors((current) => {
        const next = {...current};
        delete next[key];
        return next;
      });
    }
  }

  function validateContactOnBlur(field: 'phone' | 'email') {
    const message =
      field === 'phone' ? validatePhone(form.phone) : validateEmail(form.email);
    setFieldErrors((current) => {
      const next = {...current};
      if (message) {
        next[field] = message;
      } else {
        delete next[field];
      }
      return next;
    });
  }

  async function sendOrder(attempt: PendingOrder) {
    if (!user || submittingRef.current) {
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    setServerError('');
    try {
      // Persist before sending so a reload can retry exactly the same request.
      try {
        savePendingOrder(user.id, attempt);
      } catch {
        setServerError(
          'Не удалось сохранить данные для безопасного повтора. Заказ не отправлен.',
        );
        return;
      }
      setPending(attempt);
      const order = await api.orders.create(attempt.payload, attempt.key);
      removePurchased(attempt.payload.items);
      clearPendingOrder(user.id);
      setPending(null);
      setSuccessOrder(order);
      setForm(initialForm);
      setFieldErrors({});
      setSelected(new Set());
    } catch (reason) {
      if (
        reason instanceof ApiError &&
        [
          'validation_failed',
          'invalid_cart',
          'missing_idempotency_key',
        ].includes(reason.code)
      ) {
        clearPendingOrder(user.id);
        setPending(null);
        if (Object.keys(reason.fields).length > 0) {
          setFieldErrors(reason.fields);
        } else {
          setServerError(reason.message);
        }
      } else {
        setServerError(
          'Результат заказа неизвестен. Повторите проверку предыдущего заказа, прежде чем оформлять новый.',
        );
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  async function submitOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !user ||
      submittingRef.current ||
      pending ||
      ids.length === 0 ||
      goodsLoading ||
      goodsError ||
      cartGoods.length !== ids.length
    ) {
      return;
    }
    // Another tab may have started an order since this page was opened.
    const existing = loadPendingOrder(user.id);
    if (existing) {
      setPending(existing);
      return;
    }
    const errors = validateForm(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }
    const payload: CheckoutPayload = {
      items: ids.map((id) => ({goodId: id, quantity: items[id]})),
      phone: form.phone.trim(),
      email: form.email.trim(),
      delivery: form.delivery,
      address: form.delivery === 'delivery' ? form.address.trim() : '',
      payment: form.payment as 'card' | 'cash',
      packaging: form.packaging,
    };
    await sendOrder({key: createIdempotencyKey(), payload});
  }

  function closeSuccess() {
    setSuccessOrder(null);
    setTab('history');
  }

  return (
    <section className="container cart-page">
      <div className="page-heading">
        <h1 className="page-title">Корзина</h1>
      </div>

      <div className="tabs" role="tablist" aria-label="Корзина и заказы">
        <button
          className={classNames('tab', tab === 'cart' && 'is-active')}
          type="button"
          role="tab"
          aria-selected={tab === 'cart'}
          onClick={() => setTab('cart')}
        >
          Корзина
        </button>
        <button
          className={classNames('tab', tab === 'history' && 'is-active')}
          type="button"
          role="tab"
          aria-selected={tab === 'history'}
          onClick={() => setTab('history')}
        >
          История заказов
        </button>
      </div>

      {tab === 'history' ? (
        <div className="history-panel" role="tabpanel">
          {ordersLoading && (
            <div className="page-loader page-loader-inline" role="status">
              <span className="spinner" /> Загружаем заказы…
            </div>
          )}
          {ordersError && (
            <div className="alert alert-error" role="alert">
              {ordersError}
            </div>
          )}
          {!ordersLoading && !ordersError && orders.length === 0 && (
            <div className="cart-empty">
              <h2>Заказов пока нет</h2>
              <p>Оформите первый заказ — он появится в истории покупок.</p>
              <Link className="button button-primary" to="/catalog">
                Перейти в каталог
              </Link>
            </div>
          )}
          {orders.length > 0 && (
            <div className="order-history">
              {orders.map((order) => (
                <div className="order-history-row" key={order.number}>
                  <span className="order-number">
                    № {order.number} от {formatDate(order.createdAt)}
                  </span>
                  <span>{itemCountLabel(order.itemCount)}</span>
                  <strong>{formatPrice(order.total)}</strong>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="cart-panel" role="tabpanel">
          {pending && (
            <div className="alert alert-error" role="alert">
              <span>
                Результат предыдущего заказа неизвестен. Повтор отправит прежние
                состав и данные и, если заказ ещё не создан, оформит его.
              </span>
              <button
                className="button button-secondary button-small"
                type="button"
                disabled={submitting}
                onClick={() => void sendOrder(pending)}
              >
                Повторить предыдущий заказ
              </button>
            </div>
          )}
          {goodsError && (
            <div className="alert alert-error" role="alert">
              {goodsError}
            </div>
          )}
          {goodsLoading && ids.length > 0 && (
            <div className="page-loader page-loader-inline" role="status">
              <span className="spinner" /> Загружаем корзину…
            </div>
          )}

          {!goodsLoading && ids.length === 0 ? (
            <div className="cart-empty">
              <h2>Пока пусто</h2>
              <p>
                Ознакомьтесь с новинками и хитами на главной или найдите нужное
                в каталоге.
              </p>
              <div className="cart-empty-actions">
                <Link className="button button-primary" to="/catalog">
                  Перейти в каталог
                </Link>
                <Link className="button button-secondary" to="/">
                  Главная страница
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="cart-toolbar">
                <label className="check-row select-all">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={() =>
                      setSelected(allSelected ? new Set() : new Set(ids))
                    }
                  />
                  <span>Выбрать все</span>
                </label>
                {selected.size > 0 && (
                  <button
                    className="button button-danger-ghost button-small"
                    type="button"
                    onClick={() => setDeleteRequest({ids: [...selected]})}
                  >
                    <TrashIcon width={17} height={17} /> Удалить выбранные (
                    {selected.size})
                  </button>
                )}
              </div>

              <div className="cart-list">
                {cartGoods.map((good) => {
                  const quantity = items[good.id];
                  return (
                    <article className="cart-row" key={good.id}>
                      <label className="cart-check">
                        <input
                          type="checkbox"
                          checked={selected.has(good.id)}
                          onChange={() => toggleSelected(good.id)}
                          aria-label={`Выбрать ${good.name}`}
                        />
                      </label>
                      <img
                        className="cart-row-image"
                        src={good.imageUrl}
                        alt={good.name}
                      />
                      <div className="cart-row-main">
                        <h2>{good.name}</h2>
                        <span className="cart-unit-price">
                          {formatPrice(good.price)} за шт.
                        </span>
                      </div>
                      <QuantityControl
                        quantity={quantity}
                        onChange={(next) => setQuantity(good.id, next)}
                        compact
                      />
                      <strong className="cart-line-total">
                        {formatPrice(good.price * quantity)}
                      </strong>
                      <button
                        className="cart-delete"
                        type="button"
                        onClick={() =>
                          setDeleteRequest({
                            ids: [good.id],
                            productName: good.name,
                          })
                        }
                      >
                        Удалить
                      </button>
                    </article>
                  );
                })}
              </div>

              {cartGoods.length > 0 && (
                <div className="cart-summary-line">
                  <span>
                    {itemCountLabel(
                      ids.reduce((sum, id) => sum + items[id], 0),
                    )}{' '}
                    на
                  </span>
                  <strong>{formatPrice(total)}</strong>
                </div>
              )}

              {cartGoods.length > 0 && (
                <section className="checkout-section">
                  <h2 className="section-title">Оформление заказа</h2>
                  <form
                    className="checkout-form"
                    noValidate
                    onSubmit={submitOrder}
                  >
                    <div className="form-grid">
                      <div
                        className={classNames(
                          'form-field',
                          fieldErrors.phone && 'has-error',
                        )}
                      >
                        <label htmlFor="checkout-phone">
                          Телефон <span className="required">*</span>
                        </label>
                        <input
                          id="checkout-phone"
                          name="phone"
                          type="tel"
                          autoComplete="tel"
                          placeholder="+7 (___) ___-__-__"
                          maxLength={32}
                          value={form.phone}
                          onChange={(event) =>
                            setFormField('phone', event.target.value)
                          }
                          onBlur={() => validateContactOnBlur('phone')}
                          aria-invalid={Boolean(fieldErrors.phone)}
                          aria-describedby={
                            fieldErrors.phone
                              ? 'checkout-phone-error'
                              : undefined
                          }
                        />
                        {fieldErrors.phone && (
                          <p className="field-error" id="checkout-phone-error">
                            {fieldErrors.phone}
                          </p>
                        )}
                      </div>
                      <div
                        className={classNames(
                          'form-field',
                          fieldErrors.email && 'has-error',
                        )}
                      >
                        <label htmlFor="checkout-email">E-mail</label>
                        <input
                          id="checkout-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          placeholder="you@example.ru"
                          maxLength={254}
                          value={form.email}
                          onChange={(event) =>
                            setFormField('email', event.target.value)
                          }
                          onBlur={() => validateContactOnBlur('email')}
                          aria-invalid={Boolean(fieldErrors.email)}
                          aria-describedby={
                            fieldErrors.email
                              ? 'checkout-email-error'
                              : undefined
                          }
                        />
                        {fieldErrors.email && (
                          <p className="field-error" id="checkout-email-error">
                            {fieldErrors.email}
                          </p>
                        )}
                      </div>
                    </div>

                    <fieldset className="form-field radio-fieldset">
                      <legend>Способ получения</legend>
                      <div className="radio-row">
                        <label
                          className={classNames(
                            'radio-card',
                            form.delivery === 'pickup' && 'is-checked',
                          )}
                        >
                          <input
                            type="radio"
                            name="delivery"
                            value="pickup"
                            checked={form.delivery === 'pickup'}
                            onChange={() => setFormField('delivery', 'pickup')}
                          />
                          <span>Самовывоз</span>
                        </label>
                        <label
                          className={classNames(
                            'radio-card',
                            form.delivery === 'delivery' && 'is-checked',
                          )}
                        >
                          <input
                            type="radio"
                            name="delivery"
                            value="delivery"
                            checked={form.delivery === 'delivery'}
                            onChange={() =>
                              setFormField('delivery', 'delivery')
                            }
                          />
                          <span>Доставка</span>
                        </label>
                      </div>
                    </fieldset>

                    {form.delivery === 'delivery' && (
                      <div
                        className={classNames(
                          'form-field',
                          fieldErrors.address && 'has-error',
                        )}
                      >
                        <label htmlFor="checkout-address">
                          Адрес доставки <span className="required">*</span>
                        </label>
                        <input
                          id="checkout-address"
                          name="address"
                          autoComplete="street-address"
                          placeholder="Улица, дом, квартира"
                          value={form.address}
                          onChange={(event) =>
                            setFormField('address', event.target.value)
                          }
                          aria-invalid={Boolean(fieldErrors.address)}
                        />
                        {fieldErrors.address && (
                          <p className="field-error">{fieldErrors.address}</p>
                        )}
                      </div>
                    )}

                    <div
                      className={classNames(
                        'form-field',
                        fieldErrors.payment && 'has-error',
                      )}
                    >
                      <label htmlFor="checkout-payment">Способ оплаты</label>
                      <select
                        id="checkout-payment"
                        name="payment"
                        value={form.payment}
                        onChange={(event) =>
                          setFormField(
                            'payment',
                            event.target.value as CheckoutForm['payment'],
                          )
                        }
                        aria-invalid={Boolean(fieldErrors.payment)}
                      >
                        <option value="">Не выбрано</option>
                        <option value="card">По карте</option>
                        <option value="cash">Наличными</option>
                      </select>
                      {fieldErrors.payment && (
                        <p className="field-error">{fieldErrors.payment}</p>
                      )}
                    </div>

                    <label className="check-row packaging-row">
                      <input
                        type="checkbox"
                        checked={form.packaging}
                        onChange={(event) =>
                          setFormField('packaging', event.target.checked)
                        }
                      />
                      <span>Нужна упаковка</span>
                    </label>

                    <button
                      className="button button-primary checkout-submit"
                      type="submit"
                      disabled={
                        submitting ||
                        Boolean(pending) ||
                        goodsLoading ||
                        Boolean(goodsError) ||
                        cartGoods.length !== ids.length
                      }
                    >
                      {submitting ? 'Оформляем…' : 'Оформить заказ'}
                    </button>
                  </form>
                </section>
              )}
            </>
          )}
        </div>
      )}

      <Modal
        open={Boolean(deleteRequest)}
        onClose={() => setDeleteRequest(null)}
        title="Удаление товара"
      >
        <p className="modal-message">
          {deleteRequest?.productName
            ? `Вы уверены, что хотите удалить «${deleteRequest.productName}» из корзины?`
            : `Вы уверены, что хотите удалить выбранные товары (${deleteRequest?.ids.length ?? 0})?`}
        </p>
        <div className="modal-actions">
          <button
            className="button button-secondary"
            type="button"
            onClick={() => setDeleteRequest(null)}
          >
            Отмена
          </button>
          <button
            className="button button-danger"
            type="button"
            onClick={confirmDelete}
          >
            Да, удалить
          </button>
        </div>
      </Modal>

      <Modal
        open={Boolean(successOrder)}
        onClose={closeSuccess}
        title="Спасибо за заказ!"
        className="success-modal"
      >
        <span className="success-icon">
          <CheckIcon width={38} height={38} />
        </span>
        <p className="success-text">Спасибо, ваш заказ успешно оформлен.</p>
        <p className="modal-message">
          Номер заказа <strong>{successOrder?.number}</strong>. Мы свяжемся с
          вами в течение 10 минут, чтобы уточнить удобное время доставки.
        </p>
        <div className="modal-actions">
          <button
            className="button button-primary"
            type="button"
            onClick={closeSuccess}
          >
            История заказов
          </button>
        </div>
      </Modal>

      <Modal
        open={Boolean(serverError)}
        onClose={() => setServerError('')}
        title="Оформление заказа"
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
