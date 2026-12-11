export interface User {
  id: number;
  username: string;
}

export interface GoodSpecs {
  [key: string]: string;
}

export interface Good {
  id: number;
  name: string;
  description: string;
  price: number;
  category: string;
  color: string;
  rating: number;
  isNew: boolean;
  isHit: boolean;
  popularity: number;
  releasedAt: string;
  imageUrl: string;
  specs: GoodSpecs;
}

export interface GoodPage {
  items: Good[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
}

export interface Facets {
  categories: string[];
  colors: string[];
  priceMin: number;
  priceMax: number;
}

export interface Showcase {
  hits: Good[];
  new: Good[];
}

export interface OrderItem {
  goodId: number;
  name: string;
  imageUrl: string;
  price: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  number: number;
  createdAt: string;
  phone: string;
  email?: string;
  delivery: 'pickup' | 'delivery';
  address?: string;
  payment: 'card' | 'cash';
  packaging: boolean;
  total: number;
  itemCount: number;
  items: OrderItem[];
}

export interface CatalogQuery {
  categories: string[];
  colors: string[];
  priceMin: number | null;
  priceMax: number | null;
  sort: 'new' | 'popularity' | 'price';
  order: 'asc' | 'desc';
  page: number;
  pageSize?: number;
}

export interface CheckoutPayload {
  items: Array<{goodId: number; quantity: number}>;
  phone: string;
  email: string;
  delivery: 'pickup' | 'delivery';
  address: string;
  payment: 'card' | 'cash';
  packaging: boolean;
}
