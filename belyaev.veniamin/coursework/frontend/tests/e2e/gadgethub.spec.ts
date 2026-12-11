import {expect, test, type Page} from '@playwright/test';

const username = process.env.GH_DEMO_USER ?? 'demo';
const password = process.env.GH_DEMO_PASSWORD ?? '';

test.describe('Gadget Hub browser scenarios', () => {
  test.skip(
    !password,
    'Demo password is not available; run make e2e so it can read .env.',
  );

  async function login(page: Page) {
    await page.goto('/login');
    await page.getByLabel('Логин').fill(username);
    await page.getByLabel('Пароль').fill(password);
    await page.getByRole('button', {name: 'Войти', exact: true}).click();
    await expect(
      page.getByRole('heading', {name: 'Хиты продаж'}),
    ).toBeVisible();
  }

  test('protected routes require a session and login opens the home page', async ({
    page,
  }) => {
    await page.goto('/catalog');
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole('heading', {name: 'Вход в аккаунт'}),
    ).toBeVisible();

    await login(page);
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('button', {name: 'Выйти'})).toBeVisible();

    await page.getByRole('button', {name: 'Выйти'}).click();
    await expect(page.getByRole('link', {name: 'Войти'})).toBeVisible();
  });

  test('catalog filters, product modal, cart and checkout work end to end', async ({
    page,
  }) => {
    await login(page);
    await page.getByRole('link', {name: 'Каталог', exact: true}).click();
    await expect(page).toHaveURL(/\/catalog$/);
    await expect(page.locator('.product-card')).toHaveCount(9);

    await page.getByRole('checkbox', {name: 'Смартфоны'}).check();
    await page.getByRole('button', {name: 'Показать'}).click();
    await expect(page).toHaveURL(/category=/);
    await expect(page.locator('.catalog-total')).toContainText('3');

    await page.locator('.product-card').first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page
      .getByRole('dialog')
      .getByRole('button', {name: 'В корзину'})
      .click();
    await page.getByRole('button', {name: 'Закрыть'}).click();
    await expect(page.getByRole('link', {name: /Корзина/})).toContainText('1');

    await page.getByRole('link', {name: /Корзина/}).click();
    await expect(page.getByRole('heading', {name: 'Корзина'})).toBeVisible();
    await expect(page.locator('.cart-row')).toHaveCount(1);

    await page.getByLabel('Телефон *').fill('123');
    await page.getByLabel('E-mail').fill('bad@example');
    await page.getByRole('button', {name: 'Оформить заказ'}).click();
    await expect(
      page.getByText('Введите корректный номер телефона'),
    ).toBeVisible();
    await expect(page.getByText('Введите корректный e-mail')).toBeVisible();

    await page.getByLabel('Телефон *').fill('+7 (999) 123-45-67');
    await page.getByLabel('E-mail').fill('e2e@example.ru');
    await page.getByRole('radio', {name: 'Доставка'}).check();
    await page
      .getByLabel('Адрес доставки *')
      .fill('Санкт-Петербург, Невский проспект, 1');
    await page.getByLabel('Способ оплаты').selectOption('card');
    await page.getByRole('button', {name: 'Оформить заказ'}).click();

    await expect(
      page.getByRole('heading', {name: 'Спасибо за заказ!'}),
    ).toBeVisible();
    await expect(page.locator('.success-text')).toContainText(
      'заказ успешно оформлен',
    );

    await page.getByRole('button', {name: 'История заказов'}).click();
    const orderRow = page.locator('.order-history-row').first();
    await expect(orderRow).toBeVisible();
    await expect(orderRow.locator('.order-number')).toContainText('№ 100');

    const numberText = await orderRow.locator('.order-number').innerText();
    const orderNumber = numberText.match(/№\s*(\d+)/)?.[1];
    expect(orderNumber).toBeTruthy();

    await expect(orderRow).not.toHaveAttribute('href');
    await expect(orderRow).toContainText('₽');
    await expect(page).toHaveURL(/\/cart\?tab=history$/);
  });
});
