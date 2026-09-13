import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { api, type ApiProduct, type ApiUser } from "@/lib/api";

type CartLine = { product: ApiProduct; qty: number };

type Store = {
  products: ApiProduct[];
  loading: boolean;
  user: ApiUser | null;
  cart: CartLine[];
  refresh: () => void;
  addToCart: (p: ApiProduct) => void;
  removeFromCart: (index: number) => void;
  clearCart: () => void;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name?: string) => Promise<void>;
  logout: () => Promise<void>;
  cartTotal: number;
};

const Ctx = createContext<Store | null>(null);

const fallback: ApiProduct[] = [
  {
    id: "p1",
    slug: "saffron-veil",
    name: "Saffron Veil",
    collection: "Extrait de Parfum",
    price: 2850,
    priceKurus: 285000,
    volume: "50 ml",
    notes: "Safran · Kehribar · Süet",
    badge: "Editörün seçimi",
    tone: "#d88424",
    image: "https://images.unsplash.com/photo-1547887538-e3a2f32cb1cc?auto=format&fit=crop&w=900&q=85",
    stock: 40,
  },
  {
    id: "p2",
    slug: "velvet-resin",
    name: "Velvet Resin",
    collection: "Eau de Parfum",
    price: 2190,
    priceKurus: 219000,
    volume: "50 ml",
    notes: "Reçine · Tonka · Vanilya",
    tone: "#8b2e16",
    image: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=900&q=85",
    stock: 60,
  },
  {
    id: "p3",
    slug: "golden-hour",
    name: "Golden Hour",
    collection: "Eau de Toilette",
    price: 1680,
    priceKurus: 168000,
    volume: "75 ml",
    notes: "Neroli · Amber · Sedir",
    badge: "Yeni",
    tone: "#e7a21c",
    image: "https://images.unsplash.com/photo-1588405748880-12d1d2a59f75?auto=format&fit=crop&w=900&q=85",
    stock: 80,
  },
  {
    id: "p4",
    slug: "milky-skin",
    name: "Milky Skin",
    collection: "Eau Fraîche",
    price: 1290,
    priceKurus: 129000,
    volume: "75 ml",
    notes: "Misk · İris · Pirinç",
    tone: "#e8d9b4",
    image: "https://images.unsplash.com/photo-1615634260167-c8cdede054de?auto=format&fit=crop&w=900&q=85",
    stock: 100,
  },
];

export function StoreProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<ApiProduct[]>(fallback);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<ApiUser | null>(null);
  const [cart, setCart] = useState<CartLine[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("aa-cart") ?? "[]") as CartLine[];
    } catch {
      return [];
    }
  });

  const refresh = useCallback(() => {
    api
      .products()
      .then((list) => {
        if (list.length > 0) setProducts(list);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
    api
      .me()
      .then(setUser)
      .catch(() => {});
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    localStorage.setItem("aa-cart", JSON.stringify(cart));
  }, [cart]);

  const addToCart = useCallback((p: ApiProduct) => {
    setCart((c) => {
      const i = c.findIndex((l) => l.product.id === p.id);
      if (i >= 0) {
        const next = [...c];
        next[i] = { ...next[i], qty: next[i].qty + 1 };
        return next;
      }
      return [...c, { product: p, qty: 1 }];
    });
    api.cartAdd({ productId: p.slug || p.id, qty: 1 }).catch(() => {});
  }, []);

  const removeFromCart = useCallback((index: number) => {
    setCart((c) => c.filter((_, i) => i !== index));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const login = useCallback(async (email: string, password: string) => {
    const u = await api.login({ email, password });
    setUser(u);
  }, []);

  const register = useCallback(async (email: string, password: string, name?: string) => {
    const u = await api.register({ email, password, name });
    setUser(u);
  }, []);

  const logout = useCallback(async () => {
    await api.logout().catch(() => {});
    setUser(null);
  }, []);

  const cartTotal = useMemo(() => cart.reduce((t, l) => t + l.product.price * l.qty, 0), [cart]);

  const value = useMemo(
    () => ({ products, loading, user, cart, refresh, addToCart, removeFromCart, clearCart, login, register, logout, cartTotal }),
    [products, loading, user, cart, refresh, addToCart, removeFromCart, clearCart, login, register, logout, cartTotal],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("StoreProvider gerekli");
  return v;
}
