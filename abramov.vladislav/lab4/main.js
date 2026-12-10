import {Book, Library, createId} from './model.js';

const STORAGE_KEY = 'libraryData';
const ASYNC_DELAY = 500;

let libraries = [];

document.addEventListener('DOMContentLoaded', () => {
  load();
  renderAll();
  setup();
});

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function load() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    libraries = getDefaults();
    return;
  }
  try {
    const parsed = JSON.parse(saved);
    libraries = parsed.libraries.map((lib) => {
      const library = new Library(lib.name, lib.id ?? createId());
      library.books = lib.books.map(
        (b) => new Book(b.title, b.author, b.year, b.genre, b.id ?? createId()),
      );
      return library;
    });
  } catch {
    libraries = getDefaults();
  }
}

function getDefaults() {
  const city = new Library('Городская библиотека');
  city.addBook(new Book('Война и мир', 'Лев Толстой', 1869, 'Роман'));
  city.addBook(
    new Book('Преступление и наказание', 'Фёдор Достоевский', 1866, 'Роман'),
  );

  const university = new Library('Университетская библиотека');
  university.addBook(
    new Book('Гарри Поттер', 'Дж. К. Роулинг', 1997, 'Фэнтези'),
  );
  university.addBook(new Book('1984', 'Джордж Оруэлл', 1949, 'Антиутопия'));

  return [city, university];
}

function save() {
  const data = {
    libraries: libraries.map((lib) => ({
      id: lib.id,
      name: lib.name,
      books: lib.books.map((b) => ({
        id: b.id,
        title: b.title,
        author: b.author,
        year: b.year,
        genre: b.genre,
      })),
    })),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error('Не удалось сохранить состояние:', error);
  }
}

function renderAll() {
  renderLibraries();
  updateLibrarySelect();
}

function renderLibraries() {
  const container = document.querySelector('[data-testid="entity-list"]');
  container.innerHTML = '';

  if (libraries.length === 0) {
    container.innerHTML =
      '<p class="empty-state">Нет библиотек. Добавьте первую!</p>';
    return;
  }

  libraries.forEach((library) => {
    const card = document.createElement('div');
    card.className = 'book-card';
    card.setAttribute('data-testid', 'entity-card');
    card.dataset.libraryId = library.id;

    const booksHtml = library.books
      .map(
        (book) => `
        <div class="book-item" data-book-id="${book.id}">
          <div>
            <strong>${escapeHtml(book.title)}</strong> — ${escapeHtml(book.author)}
            (${book.year}, ${escapeHtml(book.genre)})
          </div>
          <button class="delete-book-btn"
                  data-library-id="${library.id}"
                  data-book-id="${book.id}">
            Удалить книгу
          </button>
        </div>
      `,
      )
      .join('');

    card.innerHTML = `
      <h4>${escapeHtml(library.name)}</h4>
      <p><strong>Книг:</strong> ${library.booksCount}</p>
      <div class="books-inside">
        ${booksHtml || '<p class="empty-state">Нет книг</p>'}
      </div>
      <button class="delete-btn" data-testid="delete-entity" data-library-id="${library.id}">
        Удалить библиотеку
      </button>
    `;

    container.appendChild(card);
  });
}

function updateLibrarySelect() {
  const select = document.getElementById('library-select');
  const currentValue = select.value;
  select.innerHTML = '<option value="">Выберите библиотеку</option>';

  libraries.forEach((library) => {
    const option = document.createElement('option');
    option.value = library.id;
    option.textContent = library.name;
    select.appendChild(option);
  });

  if (currentValue && libraries.some((lib) => lib.id === currentValue)) {
    select.value = currentValue;
  }
}

function setup() {
  const container = document.querySelector('[data-testid="entity-list"]');
  container.addEventListener('click', (event) => {
    const bookBtn = event.target.closest('.delete-book-btn');
    if (bookBtn) {
      const {libraryId, bookId} = bookBtn.dataset;
      asyncOp(() => {
        const library = libraries.find((lib) => lib.id === libraryId);
        if (!library) {
          return;
        }
        library.removeBookById(bookId);
      }).catch(console.error);
      return;
    }

    const libraryBtn = event.target.closest('[data-testid="delete-entity"]');
    if (libraryBtn) {
      const {libraryId} = libraryBtn.dataset;
      asyncOp(() => {
        const index = libraries.findIndex((lib) => lib.id === libraryId);
        if (index !== -1) {
          libraries.splice(index, 1);
        }
      }).catch(console.error);
    }
  });

  const libraryForm = document.getElementById('library-form');
  libraryForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = new FormData(e.target).get('name').trim();
    if (!name) {
      alert('Введите название библиотеки');
      return;
    }
    asyncOp(() => {
      libraries.push(new Library(name));
    }).catch(console.error);
    e.target.reset();
  });

  const bookForm = document.getElementById('book-form');
  bookForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const libraryId = formData.get('librarySelect');
    const title = formData.get('title');
    const author = formData.get('author');
    const year = formData.get('year');
    const genre = formData.get('genre');

    if (!libraries.some((lib) => lib.id === libraryId)) {
      alert('Выберите библиотеку');
      return;
    }

    asyncOp(() => {
      const library = libraries.find((lib) => lib.id === libraryId);
      if (!library) {
        return;
      }
      library.addBook(new Book(title, author, year, genre));
    }).catch(console.error);
    e.target.reset();
  });
}

function asyncOp(operation) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        operation();
        save();
        renderAll();
        resolve();
      } catch (error) {
        reject(error);
      }
    }, ASYNC_DELAY);
  });
}
