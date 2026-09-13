const base = import.meta.env.VITE_API_URL ?? "";

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${base}${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error ?? `Hata: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export type ApiProduct = {
  id: string;
  slug: string;
  name: string;
  collection: string;
  price: number;
  priceKurus: number;
  volume: string;
  notes: string;
  badge?: string | null;
  tone: string;
  image: string;
  stock: number;
};

export type ApiUser = { id: string; email: string; name?: string; role: "USER" | "ADMIN" };

export type ApiOrder = {
  id: string;
  email: string;
  status: string;
  totalKurus: number;
  createdAt?: string;
  items: { productId: string; qty: number; unitPriceKurus: number }[];
};

export const api = {
  health: () => req<{ ok: boolean; db: boolean; stripe: string }>("/api/health"),
  products: (params?: { q?: string; collection?: string }) => {
    const sp = new URLSearchParams();
    if (params?.q) sp.set("q", params.q);
    if (params?.collection) sp.set("collection", params.collection);
    const qs = sp.toString();
    return req<ApiProduct[]>(`/api/products${qs ? `?${qs}` : ""}`);
  },
  me: () => req<ApiUser>("/api/auth/me"),
  register: (body: { email: string; password: string; name?: string }) =>
    req<ApiUser>("/api/auth/register", { method: "POST", body: JSON.stringify(body) }),
  login: (body: { email: string; password: string }) =>
    req<ApiUser>("/api/auth/login", { method: "POST", body: JSON.stringify(body) }),
  logout: () => req<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),
  cartAdd: (body: { productId: string; qty: number }) =>
    req<unknown>("/api/cart", { method: "POST", body: JSON.stringify(body) }),
  checkout: (body: {
    email: string;
    name: string;
    city: string;
    address: string;
    phone?: string;
    items: { productId: string; qty: number }[];
  }) =>
    req<{ orderId: string; totalKurus: number; clientSecret: string; mock: boolean }>(
      "/api/orders/checkout",
      { method: "POST", body: JSON.stringify(body) },
    ),
  orders: () => req<ApiOrder[]>("/api/orders"),
  adminCreateProduct: (body: Record<string, unknown>) =>
    req<ApiProduct>("/api/admin/products", { method: "POST", body: JSON.stringify(body) }),
  adminUpdateOrder: (id: string, status: string) =>
    req<ApiOrder>(`/api/admin/orders/${id}`, { method: "PUT", body: JSON.stringify({ status }) }),
};

export function formatPrice(price: number) {
  return new Intl.NumberFormat("tr-TR").format(price) + " TL";
}
