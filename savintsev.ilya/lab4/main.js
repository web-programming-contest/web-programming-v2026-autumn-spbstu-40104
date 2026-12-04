import {Product} from './model.js';

let products = [];

const productList = document.getElementById('product-list');
const productForm = document.getElementById('product-form');

// ALL PRODUCTS LOGIC

productForm.addEventListener('submit', submitProduct);

async function submitProduct(event) {
  event.preventDefault();

  const data = new FormData(event.target);

  const product = new Product(
    Number(data.get('id')),
    data.get('name'),
    [],
    Number(data.get('price')),
  );

  if (await addProduct(product)) {
    event.target.reset();
  }
}

function renderProducts() {
  productList.innerHTML = '';

  for (const pr of products) {
    productList.append(createProductCard(pr));
  }
}

function createProductCard(pr) {
  const productCard = document.createElement('div');
  productCard.className = 'product-card';
  productCard.setAttribute('data-testid', 'entity-card');

  productCard.append(
    createProductInfo(pr),
    createCategoriesList(pr),
    createCategoryForm(pr.id),
    createDeleteButton(pr.id),
  );

  return productCard;
}

function createProductInfo(pr) {
  const productInfo = document.createElement('div');
  productInfo.className = 'product-info';

  const idSpan = document.createElement('span');
  idSpan.className = 'id';
  idSpan.textContent = `№ ${pr.id}`;

  const nameSpan = document.createElement('span');
  nameSpan.className = 'name';
  nameSpan.textContent = pr.name;

  const priceSpan = document.createElement('span');
  priceSpan.className = 'price';
  priceSpan.textContent = `${pr.price} $`;

  productInfo.append(idSpan, nameSpan, priceSpan);

  return productInfo;
}

function createDeleteButton(id) {
  const deleteButton = document.createElement('button');
  deleteButton.type = 'button';
  deleteButton.className = 'delete-button';
  deleteButton.textContent = 'Delete Product';
  deleteButton.setAttribute('data-testid', 'delete-entity');

  deleteButton.addEventListener('click', () => {
    removeProduct(id);
  });

  return deleteButton;
}

function createCategoriesList(pr) {
  const categoriesDiv = document.createElement('div');
  categoriesDiv.className = 'categories';

  const categoryCount = document.createElement('span');
  categoryCount.className = 'category-count';
  categoryCount.textContent = `Categories (${pr.categoryCount})`;

  const categoryControls = document.createElement('div');
  categoryControls.className = 'category-controls';

  const select = document.createElement('select');

  const placeholder = document.createElement('option');
  placeholder.textContent = 'Select category';
  placeholder.value = '';
  placeholder.disabled = true;
  placeholder.selected = true;

  select.append(placeholder);

  for (const category of pr.categories) {
    const option = document.createElement('option');
    option.value = category;
    option.textContent = category;

    select.append(option);
  }

  const deleteButton = document.createElement('button');
  deleteButton.type = 'button';
  deleteButton.className = 'delete-category-button';
  deleteButton.textContent = 'Delete Category';
  deleteButton.disabled = true;

  select.addEventListener('change', () => {
    deleteButton.disabled = !select.value;
  });

  deleteButton.addEventListener('click', () => {
    removeCategory(pr.id, select.value);
  });

  categoryControls.append(select, deleteButton);
  categoriesDiv.append(categoryCount, categoryControls);

  return categoriesDiv;
}

function createCategory(id, category) {
  const categoryDiv = document.createElement('div');
  categoryDiv.className = 'category';

  const categorySpan = document.createElement('span');
  categorySpan.textContent = category;

  const removeButton = document.createElement('button');
  removeButton.type = 'button';
  removeButton.className = 'delete-category-button';
  removeButton.textContent = 'Delete Category';

  removeButton.addEventListener('click', () => {
    removeCategory(id, category);
  });

  categoryDiv.append(categorySpan, removeButton);

  return categoryDiv;
}

function createCategoryForm(id) {
  const categoryForm = document.createElement('form');
  categoryForm.className = 'category-form';

  const categoryInput = document.createElement('input');
  categoryInput.type = 'text';
  categoryInput.name = 'category';
  categoryInput.placeholder = 'Category name';
  categoryInput.required = true;

  const addCategoryButton = document.createElement('button');
  addCategoryButton.type = 'submit';
  addCategoryButton.textContent = 'Add Category';

  categoryForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const category = categoryInput.value.trim();

    await addCategory(id, category);
  });

  categoryForm.append(categoryInput, addCategoryButton);

  return categoryForm;
}

function saveProducts() {
  localStorage.setItem('products', JSON.stringify(products));
}

function loadProducts() {
  const data = localStorage.getItem('products');

  if (data) {
    products = JSON.parse(data).map(
      (pr) => new Product(pr.id, pr.name, pr.categories, pr.price),
    );
  }

  renderProducts();
}

// ONE PRODUCT LOGIC

async function addProduct(product) {
  const op = new Promise((resolve) => {
    setTimeout(() => {
      if (products.some((pr) => pr.id === product.id)) {
        alert('Product ID already exists');
        resolve(false);
        return;
      }
      products.push(product);
      saveProducts();
      renderProducts();
      resolve(true);
      resolve();
    }, 300);
  });
  return await op;
}

async function removeProduct(id) {
  const op = new Promise((resolve) => {
    setTimeout(() => {
      products = products.filter((pr) => pr.id !== id);
      saveProducts();
      renderProducts();
      resolve();
    }, 300);
  });
  await op;
}

async function addCategory(id, category) {
  const op = new Promise((resolve) => {
    setTimeout(() => {
      const product = products.find((pr) => pr.id === id);
      if (!product || !product.addCategory(category)) {
        resolve(false);
        return;
      }
      saveProducts();
      renderProducts();
      resolve(true);
    }, 300);
  });

  return await op;
}

async function removeCategory(id, category) {
  const op = new Promise((resolve) => {
    setTimeout(() => {
      const product = products.find((pr) => pr.id === id);
      if (!product || !product.removeCategory(category)) {
        resolve(false);
        return;
      }
      saveProducts();
      renderProducts();
      resolve(true);
    }, 300);
  });

  return await op;
}

// MAIN

loadProducts();
