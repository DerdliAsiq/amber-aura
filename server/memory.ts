// In-memory fallback so `pnpm dev` works without PostgreSQL.
// When DATABASE_URL is set and reachable, Prisma is used instead.
import bcrypt from "bcryptjs";

export type MemProduct = {
  id: string;
  slug: string;
  name: string;
  collection: string;
  priceKurus: number;
  volume: string;
  notes: string;
  badge?: string | null;
  tone: string;
  image: string;
  stock: number;
  active: boolean;
};

export type MemUser = {
  id: string;
  email: string;
  passwordHash: string;
  name?: string;
  role: "USER" | "ADMIN";
};

export type MemOrder = {
  id: string;
  email: string;
  userId?: string;
  status: "PENDING" | "PAID" | "SHIPPED" | "CANCELLED";
  totalKurus: number;
  address: Record<string, unknown>;
  items: { productId: string; qty: number; unitPriceKurus: number }[];
  stripePaymentId?: string;
  createdAt: string;
};

const seedProducts: MemProduct[] = [
  {
    id: "p1",
    slug: "saffron-veil",
    name: "Saffron Veil",
    collection: "Extrait de Parfum",
    priceKurus: 285000,
    volume: "50 ml",
    notes: "Safran · Kehribar · Süet",
    badge: "Editörün seçimi",
    tone: "#d88424",
    image:
      "https://images.unsplash.com/photo-1547887538-e3a2f32cb1cc?auto=format&fit=crop&w=900&q=85",
    stock: 40,
    active: true,
  },
  {
    id: "p2",
    slug: "velvet-resin",
    name: "Velvet Resin",
    collection: "Eau de Parfum",
    priceKurus: 219000,
    volume: "50 ml",
    notes: "Reçine · Tonka · Vanilya",
    tone: "#8b2e16",
    image:
      "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=900&q=85",
    stock: 60,
    active: true,
  },
  {
    id: "p3",
    slug: "golden-hour",
    name: "Golden Hour",
    collection: "Eau de Toilette",
    priceKurus: 168000,
    volume: "75 ml",
    notes: "Neroli · Amber · Sedir",
    badge: "Yeni",
    tone: "#e7a21c",
    image:
      "https://images.unsplash.com/photo-1588405748880-12d1d2a59f75?auto=format&fit=crop&w=900&q=85",
    stock: 80,
    active: true,
  },
  {
    id: "p4",
    slug: "milky-skin",
    name: "Milky Skin",
    collection: "Eau Fraîche",
    priceKurus: 129000,
    volume: "75 ml",
    notes: "Misk · İris · Pirinç",
    tone: "#e8d9b4",
    image:
      "https://images.unsplash.com/photo-1615634260167-c8cdede054de?auto=format&fit=crop&w=900&q=85",
    stock: 100,
    active: true,
  },
];

export const mem = {
  products: [...seedProducts] as MemProduct[],
  users: [] as MemUser[],
  carts: new Map<string, { productId: string; qty: number }[]>(),
  orders: [] as MemOrder[],
  initialized: false,
};

export async function ensureMemAdmin() {
  if (mem.initialized) return;
  mem.initialized = true;
  const email = process.env.ADMIN_EMAIL ?? "admin@amberaura.local";
  const pass = process.env.ADMIN_PASSWORD ?? "admin1234";
  if (!mem.users.find((u) => u.email === email)) {
    mem.users.push({
      id: "admin-1",
      email,
      passwordHash: await bcrypt.hash(pass, 10),
      name: "Admin",
      role: "ADMIN",
    });
  }
}
