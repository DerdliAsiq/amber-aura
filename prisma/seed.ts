import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const products = [
  {
    slug: "saffron-veil",
    name: "Saffron Veil",
    collection: "Extrait de Parfum",
    priceKurus: 285000,
    volume: "50 ml",
    notes: "Safran · Kehribar · Süet",
    badge: "Editörün seçimi",
    tone: "#d88424",
    image: "https://images.unsplash.com/photo-1547887538-e3a2f32cb1cc?auto=format&fit=crop&w=900&q=85",
    stock: 40,
  },
  {
    slug: "velvet-resin",
    name: "Velvet Resin",
    collection: "Eau de Parfum",
    priceKurus: 219000,
    volume: "50 ml",
    notes: "Reçine · Tonka · Vanilya",
    tone: "#8b2e16",
    image: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=900&q=85",
    stock: 60,
  },
  {
    slug: "golden-hour",
    name: "Golden Hour",
    collection: "Eau de Toilette",
    priceKurus: 168000,
    volume: "75 ml",
    notes: "Neroli · Amber · Sedir",
    badge: "Yeni",
    tone: "#e7a21c",
    image: "https://images.unsplash.com/photo-1588405748880-12d1d2a59f75?auto=format&fit=crop&w=900&q=85",
    stock: 80,
  },
  {
    slug: "milky-skin",
    name: "Milky Skin",
    collection: "Eau Fraîche",
    priceKurus: 129000,
    volume: "75 ml",
    notes: "Misk · İris · Pirinç",
    tone: "#e8d9b4",
    image: "https://images.unsplash.com/photo-1615634260167-c8cdede054de?auto=format&fit=crop&w=900&q=85",
    stock: 100,
  },
];

async function main() {
  for (const p of products) {
    await prisma.product.upsert({
      where: { slug: p.slug },
      update: p,
      create: p,
    });
  }
  const adminEmail = process.env.ADMIN_EMAIL ?? "admin@amberaura.local";
  const adminPass = process.env.ADMIN_PASSWORD ?? "admin1234";
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      passwordHash: await bcrypt.hash(adminPass, 10),
      name: "Admin",
      role: "ADMIN",
    },
  });
  console.log(`Seed ok. Admin: ${adminEmail} / ${adminPass}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
