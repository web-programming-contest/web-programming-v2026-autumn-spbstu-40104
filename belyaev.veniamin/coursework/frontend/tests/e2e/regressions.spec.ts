import {expect, test, type Page, type Route} from '@playwright/test';

const goods = [1, 2].map((id) => ({
  id,
  name: `Товар ${id}`,
  description: 'Описание',
  price: id * 10000,
  category: 'Категория',
  color: 'Белый',
  rating: 5,
  isNew: false,
  isHit: false,
  popularity: 1,
  releasedAt: '2024-01-01T00:00:00Z',
  imageUrl: '/assets/goods/image_1.png',
  specs: {},
}));

async function mockApi(
  page: Page,
  overrides: (route: Route, path: string) => Promise<boolean> = async () =>
    false,
) {
  await page.route('**/api/v1/**', async (route) => {
    const url = new URL(route.request().url());
    if (await overrides(route, url.pathname)) {
      return;
    }
    let data: unknown;
    if (url.pathname.endsWith('/auth/csrf')) {
      data = {token: 'test'};
    } else if (url.pathname.endsWith('/auth/me')) {
      data = {user: {id: 1, username: 'demo'}};
    } else if (url.pathname.endsWith('/catalog/facets')) {
      data = {
        categories: ['Категория'],
        colors: ['Белый'],
        priceMin: 10000,
        priceMax: 20000,
      };
    } else if (url.pathname.endsWith('/goods')) {
      data = {items: goods, total: 2, page: 1, pageSize: 9, pages: 1};
    } else if (/\/goods\/\d+$/.test(url.pathname)) {
      data = goods.find(
        (item) => item.id === Number(url.pathname.split('/').pop()),
      );
    } else if (url.pathname.endsWith('/orders')) {
      data = {orders: []};
    } else if (url.pathname.endsWith('/showcase')) {
      data = {hits: [], new: []};
    } else {
      data = {};
    }
    await route.fulfill({json: data});
  });
}

async function openCart(page: Page, items: Record<number, number>) {
  await page.goto('/');
  await page.evaluate(
    (cart) =>
      localStorage.setItem('gadgethub.cart.v1', JSON.stringify({demo: cart})),
    items,
  );
  await page.goto('/cart');
}

async function fillCheckout(page: Page) {
  await page.getByLabel('Телефон *').fill('+79991234567');
  await page.getByLabel('Способ оплаты').selectOption('card');
}

function orderResponse(body: Record<string, unknown>) {
  return {
    order: {
      number: 100001,
      createdAt: '2024-01-01T00:00:00Z',
      ...body,
      total: 10000,
      itemCount: 1,
    },
  };
}

test('partial cart load blocks checkout', async ({page}) => {
  await mockApi(page, async (route, path) => {
    if (path.endsWith('/goods/2')) {
      await route.fulfill({status: 500, json: {error: {message: 'Ошибка'}}});
      return true;
    }
    return false;
  });
  await openCart(page, {1: 1, 2: 1});
  await expect(
    page.getByText('Не удалось загрузить часть товаров. Обновите страницу.'),
  ).toBeVisible();
  await expect(
    page.getByRole('button', {name: 'Оформить заказ'}),
  ).toBeDisabled();
});

test('an interrupted order is retried with the same key and payload after reload', async ({
  page,
}) => {
  const requests: Array<{key: string | undefined; body: string | null}> = [];
  await mockApi(page, async (route, path) => {
    if (path.endsWith('/orders') && route.request().method() === 'POST') {
      requests.push({
        key: route.request().headers()['idempotency-key'],
        body: route.request().postData(),
      });
      if (requests.length === 1) {
        await route.abort();
      } else {
        await route.fulfill({
          json: orderResponse(JSON.parse(requests[1].body ?? '{}')),
        });
      }
      return true;
    }
    return false;
  });
  await openCart(page, {1: 1});
  await fillCheckout(page);
  await page.getByRole('button', {name: 'Оформить заказ'}).click();
  await expect(page.getByRole('dialog')).toContainText(
    'Результат заказа неизвестен',
  );
  await page.reload();
  await expect(
    page.getByRole('button', {name: 'Повторить предыдущий заказ'}),
  ).toBeVisible();
  await expect(
    page.getByRole('button', {name: 'Оформить заказ'}),
  ).toBeDisabled();
  await page.getByRole('button', {name: 'Повторить предыдущий заказ'}).click();
  await expect(
    page.getByRole('heading', {name: 'Спасибо за заказ!'}),
  ).toBeVisible();
  expect(requests).toHaveLength(2);
  expect(requests[1]).toEqual(requests[0]);
  expect(
    await page.evaluate(() =>
      localStorage.getItem('gadgethub.pending-order.v1.1'),
    ),
  ).toBeNull();
});

test('cart changes during checkout are not deleted', async ({page}) => {
  let release!: () => void;
  const wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  let requested!: () => void;
  const started = new Promise<void>((resolve) => {
    requested = resolve;
  });
  await mockApi(page, async (route, path) => {
    if (path.endsWith('/orders') && route.request().method() === 'POST') {
      requested();
      await wait;
      await route.fulfill({
        json: orderResponse(JSON.parse(route.request().postData() ?? '{}')),
      });
      return true;
    }
    return false;
  });
  await openCart(page, {1: 1});
  await fillCheckout(page);
  await page.getByRole('button', {name: 'Оформить заказ'}).click();
  await started;
  await page.getByRole('button', {name: 'Увеличить количество'}).click();
  release();
  await expect(
    page.getByRole('heading', {name: 'Спасибо за заказ!'}),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem('gadgethub.cart.v1') ?? '{}').demo,
    ),
  ).toEqual({1: 2});
});

test('newness and popularity support ascending order', async ({page}) => {
  await mockApi(page);
  await page.goto('/catalog');
  await page.getByRole('button', {name: 'Сначала старые'}).click();
  await expect(page).toHaveURL(/sort=new&order=asc/);
  await page.getByRole('button', {name: 'Менее популярные'}).click();
  await expect(page).toHaveURL(/sort=popularity&order=asc/);
});

test('failed logout keeps the authenticated UI', async ({page}) => {
  await mockApi(page, async (route, path) => {
    if (path.endsWith('/auth/logout')) {
      await route.fulfill({status: 500, json: {error: {message: 'Ошибка'}}});
      return true;
    }
    return false;
  });
  await page.goto('/');
  await page.getByRole('button', {name: 'Выйти'}).click();
  await expect(page.getByRole('dialog')).toContainText(
    'Не удалось завершить сеанс',
  );
  await expect(page.getByRole('button', {name: 'Выйти'})).toBeVisible();
});
