import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {useAuth} from './auth';
import {clampQuantity} from './lib/format';
import {
  CART_STORAGE_KEY,
  clearCart as clearStoredCart,
  loadCart,
  saveCart,
  type CartItems,
} from './lib/cartStorage';

interface CartContextValue {
  items: CartItems;
  totalCount: number;
  countFor: (id: number) => number;
  setQuantity: (id: number, quantity: number) => void;
  add: (id: number, amount?: number) => void;
  remove: (id: number) => void;
  removeMany: (ids: number[]) => void;
  clear: () => void;
  removePurchased: (
    purchased: Array<{goodId: number; quantity: number}>,
  ) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({children}: {children: ReactNode}) {
  const {user} = useAuth();
  const username = user?.username ?? null;
  const [items, setItems] = useState<CartItems>(() => loadCart(username));

  useEffect(() => {
    setItems(loadCart(username));
  }, [username]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === CART_STORAGE_KEY) {
        setItems(loadCart(username));
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [username]);

  const update = useCallback(
    (updater: (current: CartItems) => CartItems) => {
      setItems((current) => {
        const next = updater(current);
        saveCart(username, next);
        return next;
      });
    },
    [username],
  );

  const setQuantity = useCallback(
    (id: number, quantity: number) => {
      const nextQuantity = clampQuantity(quantity);
      update((current) => {
        const next = {...current};
        if (nextQuantity === 0) {
          delete next[id];
        } else {
          next[id] = nextQuantity;
        }
        return next;
      });
    },
    [update],
  );

  const add = useCallback(
    (id: number, amount = 1) => {
      update((current) => ({
        ...current,
        [id]: clampQuantity((current[id] ?? 0) + amount),
      }));
    },
    [update],
  );

  const remove = useCallback(
    (id: number) => {
      update((current) => {
        const next = {...current};
        delete next[id];
        return next;
      });
    },
    [update],
  );

  const removeMany = useCallback(
    (ids: number[]) => {
      update((current) => {
        const next = {...current};
        for (const id of ids) {
          delete next[id];
        }
        return next;
      });
    },
    [update],
  );

  const clear = useCallback(() => {
    clearStoredCart(username);
    setItems({});
  }, [username]);

  // Only remove unchanged positions. Changes made in another tab or while a
  // request was in flight must not be silently discarded.
  const removePurchased = useCallback(
    (purchased: Array<{goodId: number; quantity: number}>) => {
      const current = loadCart(username);
      for (const item of purchased) {
        if (current[item.goodId] === item.quantity) {
          delete current[item.goodId];
        }
      }
      saveCart(username, current);
      setItems(current);
    },
    [username],
  );

  const totalCount = useMemo(
    () => Object.values(items).reduce((sum, quantity) => sum + quantity, 0),
    [items],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      totalCount,
      countFor: (id: number) => items[id] ?? 0,
      setQuantity,
      add,
      remove,
      removeMany,
      clear,
      removePurchased,
    }),
    [
      items,
      totalCount,
      setQuantity,
      add,
      remove,
      removeMany,
      clear,
      removePurchased,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const value = useContext(CartContext);
  if (!value) {
    throw new Error('useCart must be used inside CartProvider');
  }
  return value;
}
