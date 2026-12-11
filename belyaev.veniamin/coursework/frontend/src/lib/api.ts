import type {
  CheckoutPayload,
  Facets,
  Good,
  GoodPage,
  Order,
  Showcase,
  User,
  CatalogQuery,
} from '../types';

const API_ROOT = '/api/v1';
let csrfToken: string | null = null;
let csrfRequest: Promise<string> | null = null;

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: Record<string, string>;

  constructor(
    status: number,
    code: string,
    message: string,
    fields: Record<string, string> = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

interface ErrorEnvelope {
  error?: {
    code?: string;
    message?: string;
    fields?: Record<string, string>;
  };
}

interface RequestOptions extends RequestInit {
  suppressAuthEvent?: boolean;
}

export function ensureCsrf(): Promise<string> {
  if (csrfToken) {
    return Promise.resolve(csrfToken);
  }
  if (!csrfRequest) {
    csrfRequest = (async () => {
      const response = await fetch(`${API_ROOT}/auth/csrf`, {
        credentials: 'same-origin',
        headers: {Accept: 'application/json'},
      });
      if (!response.ok) {
        throw new ApiError(
          response.status,
          'csrf_unavailable',
          'Не удалось подготовить форму.',
        );
      }
      const data = (await response.json()) as {token: string};
      csrfToken = data.token;
      return data.token;
    })().finally(() => {
      csrfRequest = null;
    });
  }
  return csrfRequest;
}

function resetCsrf(): void {
  csrfToken = null;
  csrfRequest = null;
}

async function request<T>(
  path: string,
  options: RequestOptions = {},
  retryCsrf = true,
): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase();
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  if (method !== 'GET' && method !== 'HEAD') {
    headers.set('X-CSRF-Token', await ensureCsrf());
    if (options.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
  }
  const response = await fetch(`${API_ROOT}${path}`, {
    ...options,
    method,
    headers,
    credentials: 'same-origin',
  });
  if (!response.ok) {
    let payload: ErrorEnvelope = {};
    try {
      payload = (await response.json()) as ErrorEnvelope;
    } catch {
      // A proxy or network failure may not return JSON.
    }
    if (response.status === 401 && !options.suppressAuthEvent) {
      window.dispatchEvent(new Event('gadgethub:unauthorized'));
    }
    if (response.status === 403 && payload.error?.code === 'csrf_invalid') {
      resetCsrf();
      if (retryCsrf) {
        return request<T>(path, options, false);
      }
    }
    throw new ApiError(
      response.status,
      payload.error?.code ?? 'request_failed',
      payload.error?.message ?? 'Не удалось выполнить запрос.',
      payload.error?.fields ?? {},
    );
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

function catalogPath(query: CatalogQuery): string {
  const params = new URLSearchParams();
  for (const category of query.categories) {
    params.append('category', category);
  }
  for (const color of query.colors) {
    params.append('color', color);
  }
  if (query.priceMin !== null) {
    params.set('price_min', String(query.priceMin));
  }
  if (query.priceMax !== null) {
    params.set('price_max', String(query.priceMax));
  }
  params.set('sort', query.sort);
  params.set('order', query.order);
  params.set('page', String(query.page));
  params.set('page_size', String(query.pageSize ?? 9));
  return `/goods?${params.toString()}`;
}

export const api = {
  auth: {
    ensureCsrf,
    async me(): Promise<User | null> {
      try {
        const data = await request<{user: User}>('/auth/me', {
          suppressAuthEvent: true,
        });
        return data.user;
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          return null;
        }
        throw error;
      }
    },
    async login(username: string, password: string): Promise<User> {
      const data = await request<{user: User}>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({username, password}),
        suppressAuthEvent: true,
      });
      return data.user;
    },
    async logout(): Promise<void> {
      await request<void>('/auth/logout', {
        method: 'POST',
        suppressAuthEvent: true,
      });
      resetCsrf();
    },
  },
  showcase(signal?: AbortSignal): Promise<Showcase> {
    return request<Showcase>('/showcase', {signal});
  },
  catalog: {
    list(query: CatalogQuery, signal?: AbortSignal): Promise<GoodPage> {
      return request<GoodPage>(catalogPath(query), {signal});
    },
    facets(signal?: AbortSignal): Promise<Facets> {
      return request<Facets>('/catalog/facets', {signal});
    },
  },
  goods: {
    get(id: number, signal?: AbortSignal): Promise<Good> {
      return request<Good>(`/goods/${id}`, {signal});
    },
  },
  orders: {
    async list(signal?: AbortSignal): Promise<Order[]> {
      const data = await request<{orders: Order[]}>(`/orders`, {signal});
      return data.orders;
    },
    async get(number: number, signal?: AbortSignal): Promise<Order> {
      const data = await request<{order: Order}>(`/orders/${number}`, {signal});
      return data.order;
    },
    async create(payload: CheckoutPayload, key: string): Promise<Order> {
      const data = await request<{order: Order}>('/orders', {
        method: 'POST',
        headers: {'Idempotency-Key': key},
        body: JSON.stringify(payload),
      });
      return data.order;
    },
  },
};
