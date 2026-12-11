import {useCallback, useEffect, useMemo, useState} from 'react';
import {useSearchParams} from 'react-router-dom';
import {ProductCard} from '../components/ProductCard';
import {ProductModal} from '../components/ProductModal';
import {api} from '../lib/api';
import {classNames, formatPrice, itemCountLabel} from '../lib/format';
import {usePageTitle} from '../lib/usePageTitle';
import type {Facets, Good, GoodPage} from '../types';

type Sort = 'new' | 'popularity' | 'price';
type Order = 'asc' | 'desc';

interface AppliedFilters {
  categories: string[];
  colors: string[];
  priceMin: number | null;
  priceMax: number | null;
  sort: Sort;
  order: Order;
  page: number;
}

interface DraftFilters {
  categories: string[];
  colors: string[];
  priceMin: string;
  priceMax: string;
}

const PAGE_SIZE = 9;

const sortOptions: Array<{
  id: string;
  label: string;
  sort: Sort;
  order: Order;
}> = [
  {id: 'new', label: 'Новые', sort: 'new', order: 'desc'},
  {id: 'old', label: 'Сначала старые', sort: 'new', order: 'asc'},
  {id: 'popular', label: 'Популярные', sort: 'popularity', order: 'desc'},
  {
    id: 'unpopular',
    label: 'Менее популярные',
    sort: 'popularity',
    order: 'asc',
  },
  {id: 'cheap', label: 'Подешевле', sort: 'price', order: 'asc'},
  {id: 'expensive', label: 'Подороже', sort: 'price', order: 'desc'},
];

function parseApplied(params: URLSearchParams): AppliedFilters {
  const sortValue = params.get('sort');
  const orderValue = params.get('order');
  const sort: Sort =
    sortValue === 'popularity' || sortValue === 'price' ? sortValue : 'new';
  const order: Order = orderValue === 'asc' ? 'asc' : 'desc';
  const priceMin = Number(params.get('price_min'));
  const priceMax = Number(params.get('price_max'));
  const page = Number(params.get('page'));
  return {
    categories: params.getAll('category'),
    colors: params.getAll('color'),
    priceMin:
      Number.isFinite(priceMin) && params.has('price_min') ? priceMin : null,
    priceMax:
      Number.isFinite(priceMax) && params.has('price_max') ? priceMax : null,
    sort,
    order,
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

function draftFromApplied(applied: AppliedFilters): DraftFilters {
  return {
    categories: applied.categories,
    colors: applied.colors,
    priceMin:
      applied.priceMin === null
        ? ''
        : String(Math.floor(applied.priceMin / 100)),
    priceMax:
      applied.priceMax === null
        ? ''
        : String(Math.floor(applied.priceMax / 100)),
  };
}

function buildSearch(applied: AppliedFilters): URLSearchParams {
  const params = new URLSearchParams();
  for (const category of applied.categories) {
    params.append('category', category);
  }
  for (const color of applied.colors) {
    params.append('color', color);
  }
  if (applied.priceMin !== null) {
    params.set('price_min', String(applied.priceMin));
  }
  if (applied.priceMax !== null) {
    params.set('price_max', String(applied.priceMax));
  }
  if (applied.sort !== 'new' || applied.order !== 'desc') {
    params.set('sort', applied.sort);
    params.set('order', applied.order);
  }
  if (applied.page > 1) {
    params.set('page', String(applied.page));
  }
  return params;
}

function toggleValue(values: string[], value: string): string[] {
  return values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value];
}

function pageItems(pages: number): Array<number | 'ellipsis'> {
  if (pages <= 3) {
    return Array.from({length: pages}, (_, index) => index + 1);
  }
  return [1, 2, 3, 'ellipsis', pages];
}

export function CatalogPage() {
  usePageTitle('Каталог');
  const [searchParams, setSearchParams] = useSearchParams();
  const searchKey = searchParams.toString();
  const applied = useMemo(
    () => parseApplied(new URLSearchParams(searchKey)),
    [searchKey],
  );
  const [draft, setDraft] = useState<DraftFilters>(() =>
    draftFromApplied(applied),
  );
  const [facets, setFacets] = useState<Facets | null>(null);
  const [pageData, setPageData] = useState<GoodPage | null>(null);
  const [selected, setSelected] = useState<Good | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterError, setFilterError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    setDraft(draftFromApplied(parseApplied(new URLSearchParams(searchKey))));
    setFilterError('');
  }, [searchKey]);

  useEffect(() => {
    const controller = new AbortController();
    api.catalog
      .facets(controller.signal)
      .then(setFacets)
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) {
          setError(
            reason instanceof Error
              ? reason.message
              : 'Не удалось загрузить фильтры.',
          );
        }
      });
    return () => controller.abort();
  }, [reloadKey]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    api.catalog
      .list(
        {
          categories: applied.categories,
          colors: applied.colors,
          priceMin: applied.priceMin,
          priceMax: applied.priceMax,
          sort: applied.sort,
          order: applied.order,
          page: applied.page,
          pageSize: PAGE_SIZE,
        },
        controller.signal,
      )
      .then(setPageData)
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) {
          setError(
            reason instanceof Error
              ? reason.message
              : 'Не удалось загрузить каталог.',
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [applied, reloadKey]);

  const updateApplied = useCallback(
    (changes: Partial<AppliedFilters>, resetPage = true) => {
      const next: AppliedFilters = {
        ...applied,
        ...changes,
        page: resetPage ? 1 : (changes.page ?? applied.page),
      };
      setSearchParams(buildSearch(next), {replace: true});
    },
    [applied, setSearchParams],
  );

  function applyFilters() {
    const minRub = draft.priceMin.trim();
    const maxRub = draft.priceMax.trim();
    const min = minRub === '' ? null : Number(minRub);
    const max = maxRub === '' ? null : Number(maxRub);
    if (
      (min !== null && (!Number.isFinite(min) || min < 0)) ||
      (max !== null && (!Number.isFinite(max) || max < 0))
    ) {
      setFilterError('Цена должна быть неотрицательным числом.');
      return;
    }
    if (min !== null && max !== null && min > max) {
      setFilterError('Минимальная цена не может быть больше максимальной.');
      return;
    }
    setFilterError('');
    updateApplied({
      categories: draft.categories,
      colors: draft.colors,
      priceMin: min === null ? null : Math.round(min * 100),
      priceMax: max === null ? null : Math.round(max * 100),
    });
  }

  function resetFilters() {
    setDraft({categories: [], colors: [], priceMin: '', priceMax: ''});
    setFilterError('');
    setSearchParams(new URLSearchParams(), {replace: true});
  }

  const activeSort = sortOptions.find(
    (option) => option.sort === applied.sort && option.order === applied.order,
  )?.id;

  return (
    <section className="container catalog-page">
      <div className="page-heading">
        <h1 className="page-title">Каталог товаров</h1>
        <span className="catalog-total">
          {pageData ? itemCountLabel(pageData.total) : '…'}
        </span>
      </div>

      <div className="sort-row" role="group" aria-label="Сортировка товаров">
        {sortOptions.map((option) => (
          <button
            key={option.id}
            type="button"
            className={classNames(
              'chip',
              activeSort === option.id && 'is-active',
            )}
            onClick={() =>
              updateApplied({sort: option.sort, order: option.order})
            }
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className="catalog-layout">
        <div className="catalog-content">
          {error && (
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
          )}

          {loading ? (
            <div className="page-loader page-loader-inline" role="status">
              <span className="spinner" /> Загружаем товары…
            </div>
          ) : pageData && pageData.items.length === 0 ? (
            <div className="catalog-empty">
              <h2>Товары по вашему запросу не найдены</h2>
              <p>
                Попробуйте изменить цену или выбрать другие категории и цвета.
              </p>
              <button
                className="button button-primary"
                type="button"
                onClick={resetFilters}
              >
                Сбросить фильтры
              </button>
            </div>
          ) : (
            <>
              <div className="product-grid">
                {pageData?.items.map((good) => (
                  <ProductCard key={good.id} good={good} onOpen={setSelected} />
                ))}
              </div>

              {pageData && pageData.pages > 1 && (
                <nav className="pagination" aria-label="Страницы каталога">
                  {pageItems(pageData.pages).map((item, index) =>
                    item === 'ellipsis' ? (
                      <span
                        className="pagination-ellipsis"
                        key={`ellipsis-${index}`}
                      >
                        …
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        className={classNames(
                          'pagination-page',
                          item === applied.page && 'is-active',
                        )}
                        aria-current={
                          item === applied.page ? 'page' : undefined
                        }
                        onClick={() => updateApplied({page: item}, false)}
                      >
                        {item}
                      </button>
                    ),
                  )}
                </nav>
              )}
            </>
          )}
        </div>

        <aside className="filters" aria-label="Фильтры каталога">
          <div className="filter-group">
            <h2 className="filter-title">Цена, ₽</h2>
            <div className="price-inputs">
              <label>
                <span>От</span>
                <input
                  inputMode="numeric"
                  value={draft.priceMin}
                  placeholder={
                    facets ? String(Math.floor(facets.priceMin / 100)) : '0'
                  }
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      priceMin: event.target.value.replace(/[^\d]/g, ''),
                    }))
                  }
                />
              </label>
              <label>
                <span>До</span>
                <input
                  inputMode="numeric"
                  value={draft.priceMax}
                  placeholder={
                    facets ? String(Math.ceil(facets.priceMax / 100)) : '0'
                  }
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      priceMax: event.target.value.replace(/[^\d]/g, ''),
                    }))
                  }
                />
              </label>
            </div>
            {facets && (
              <p className="filter-hint">
                Доступный диапазон: {formatPrice(facets.priceMin)} —{' '}
                {formatPrice(facets.priceMax)}
              </p>
            )}
          </div>

          <fieldset className="filter-group">
            <legend className="filter-title">Тип товара</legend>
            <div className="filter-options">
              {facets?.categories.map((category) => (
                <label className="check-row" key={category}>
                  <input
                    type="checkbox"
                    checked={draft.categories.includes(category)}
                    onChange={() =>
                      setDraft((current) => ({
                        ...current,
                        categories: toggleValue(current.categories, category),
                      }))
                    }
                  />
                  <span>{category}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="filter-group">
            <legend className="filter-title">Цвет</legend>
            <div className="filter-options">
              {facets?.colors.map((color) => (
                <label className="check-row color-row" key={color}>
                  <input
                    type="checkbox"
                    checked={draft.colors.includes(color)}
                    onChange={() =>
                      setDraft((current) => ({
                        ...current,
                        colors: toggleValue(current.colors, color),
                      }))
                    }
                  />
                  <span
                    className="color-swatch"
                    data-color={color}
                    aria-hidden="true"
                  />
                  <span>{color}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <p className="filter-hint">
            Если ничего не выбрано, отображаются все варианты.
          </p>
          {filterError && (
            <p className="field-error" role="alert">
              {filterError}
            </p>
          )}
          <div className="filter-actions">
            <button
              className="button button-primary"
              type="button"
              onClick={applyFilters}
            >
              Показать
            </button>
            <button
              className="button button-secondary"
              type="button"
              onClick={resetFilters}
            >
              Сбросить
            </button>
          </div>
        </aside>
      </div>

      <ProductModal good={selected} onClose={() => setSelected(null)} />
    </section>
  );
}
