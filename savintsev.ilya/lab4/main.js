import {Product} from './model.js';

let products = [];

const productList = document.getElementById('product-list');
const productForm = document.getElementById('product-form');

productForm.addEventListener('submit', submitProduct);

function renderProducts() {
  productList.innerHTML = '';

  for (const pr of products) {
    const card = document.createElement('div');
    card.className = 'product-card';
    card.dataset.id = pr.id;

    const id = document.createElement('span');
    id.className = 'id';
    id.textContent = `№ ${pr.id}`;

    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = pr.name;

    const price = document.createElement('span');
    price.className = 'price';
    price.textContent = `${pr.price} $`;

    const categories = document.createElement('div');
    categories.className = 'categories';
    categories.textContent = pr.categories.join(', ');

    card.append(id, name, price, categories);
    productList.append(card);
  }
}

async function addProduct(product) {
  const op = new Promise((resolve) => {
    setTimeout(() => {
      if (products.some((pr) => pr.id === product.id)) {
        alert('Product ID already exists');
        return;
      }
      products.push(product);
      saveProducts();
      renderProducts();
      resolve();
    }, 300);
  });
  await op;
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

async function submitProduct(event) {
  event.preventDefault();

  const data = new FormData(event.target);

  const product = new Product(
    Number(data.get('id')),
    data.get('name'),
    [],
    Number(data.get('price')),
  );

  await addProduct(product);

  event.target.reset();
}

loadProducts();
