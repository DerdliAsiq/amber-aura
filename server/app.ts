import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import bcrypt from "bcryptjs";
import { nanoid } from "nanoid";
import { COOKIE_NAME } from "@shared/const.js";
import {
  cartAddSchema,
  checkoutSchema,
  loginSchema,
  productSchema,
  registerSchema,
} from "@shared/schema.js";
import { authOptional, clearAuthCookie, requireAdmin, requireAuth, setAuthCookie, signToken, type AuthUser } from "./auth.js";
import { checkDb, prisma } from "./db.js";
import { ensureMemAdmin, mem } from "./memory.js";
import { createPaymentIntent, getStripe, stripeAvailable } from "./stripe.js";

export function createApp() {
  const app = express();

  app.use(cors({ origin: true, credentials: true }));
  // Stripe webhook needs raw body — register before json parser
  app.post("/api/webhooks/stripe", express.raw({ type: "application/json" }), async (req, res) => {
    const stripe = getStripe();
    const sig = req.headers["stripe-signature"] as string | undefined;
    if (!stripe || !sig || !process.env.STRIPE_WEBHOOK_SECRET) {
      res.json({ received: true, mock: true });
      return;
    }
    try {
      const event = stripe.webhooks.constructEvent(
        req.body,
        sig,
        process.env.STRIPE_WEBHOOK_SECRET,
      );
      if (event.type === "payment_intent.succeeded") {
        const pi = event.data.object as { id: string };
        if (prisma && (await checkDb())) {
          await prisma.order.updateMany({
            where: { stripePaymentId: pi.id },
            data: { status: "PAID" },
          });
        } else {
          const order = mem.orders.find((o) => o.stripePaymentId === pi.id);
          if (order) order.status = "PAID";
        }
      }
      res.json({ received: true });
    } catch (e) {
      res.status(400).json({ error: String(e) });
    }
  });

  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());
  app.use(authOptional);

  const useDb = () => prisma !== null;

  const getProducts = async (q?: string, collection?: string) => {
    if (useDb() && (await checkDb())) {
      return prisma!.product.findMany({
        where: {
          active: true,
          ...(collection && collection !== "Tümü" ? { collection: { contains: collection } } : {}),
          ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { notes: { contains: q, mode: "insensitive" } }] } : {}),
        },
        orderBy: { createdAt: "asc" },
      });
    }
    await ensureMemAdmin();
    return mem.products.filter(
      (p) =>
        p.active &&
        (!collection || collection === "Tümü" || p.collection.includes(collection)) &&
        (!q || (p.name + p.notes + p.collection).toLocaleLowerCase("tr").includes(q.toLocaleLowerCase("tr"))),
    );
  };

  // --- health ---
  app.get("/api/health", async (_req, res) => {
    res.json({
      ok: true,
      db: useDb() ? await checkDb() : false,
      stripe: stripeAvailable() ? "live" : "mock",
      time: new Date().toISOString(),
    });
  });

  // --- auth ---
  app.post("/api/auth/register", async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Geçersiz veri" });
      return;
    }
    const { email, password, name } = parsed.data;
    const hash = await bcrypt.hash(password, 10);
    if (useDb() && (await checkDb())) {
      const exists = await prisma!.user.findUnique({ where: { email } });
      if (exists) {
        res.status(409).json({ error: "Bu e-posta zaten kayıtlı" });
        return;
      }
      const user = await prisma!.user.create({ data: { email, passwordHash: hash, name } });
      const token = signToken({ id: user.id, email: user.email, role: user.role as AuthUser["role"], name: user.name ?? undefined });
      setAuthCookie(res, token);
      res.json({ id: user.id, email: user.email, name: user.name, role: user.role });
      return;
    }
    await ensureMemAdmin();
    if (mem.users.find((u) => u.email === email)) {
      res.status(409).json({ error: "Bu e-posta zaten kayıtlı" });
      return;
    }
    const user = { id: nanoid(), email, passwordHash: hash, name, role: "USER" as const };
    mem.users.push(user);
    const token = signToken({ id: user.id, email, role: "USER", name });
    setAuthCookie(res, token);
    res.json({ id: user.id, email, name, role: "USER" });
  });

  app.post("/api/auth/login", async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Geçersiz veri" });
      return;
    }
    const { email, password } = parsed.data;
    if (useDb() && (await checkDb())) {
      const user = await prisma!.user.findUnique({ where: { email } });
      if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
        res.status(401).json({ error: "E-posta veya şifre hatalı" });
        return;
      }
      const token = signToken({ id: user.id, email: user.email, role: user.role as AuthUser["role"], name: user.name ?? undefined });
      setAuthCookie(res, token);
      res.json({ id: user.id, email: user.email, name: user.name, role: user.role });
      return;
    }
    await ensureMemAdmin();
    const user = mem.users.find((u) => u.email === email);
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      res.status(401).json({ error: "E-posta veya şifre hatalı" });
      return;
    }
    const token = signToken({ id: user.id, email, role: user.role, name: user.name });
    setAuthCookie(res, token);
    res.json({ id: user.id, email, name: user.name, role: user.role });
  });

  app.post("/api/auth/logout", ( _req, res) => {
    clearAuthCookie(res);
    res.json({ ok: true });
  });

  app.get("/api/auth/me", (req, res) => {
    const user = (req as express.Request & { user?: AuthUser }).user;
    if (!user) {
      res.status(401).json({ error: "Giriş gerekli" });
      return;
    }
    res.json(user);
  });

  // --- products (public) ---
  app.get("/api/products", async (req, res) => {
    const products = (await getProducts(
      req.query.q as string | undefined,
      req.query.collection as string | undefined,
    )) as Array<{
      id: string;
      slug?: string;
      name: string;
      collection: string;
      priceKurus: number;
      volume: string;
      notes: string;
      badge?: string | null;
      tone: string;
      image: string;
      stock: number;
    }>;
    const mapped = products.map((p) => ({
      id: p.id,
      slug: p.slug ?? p.id,
      name: p.name,
      collection: p.collection,
      price: Math.round(p.priceKurus / 100),
      priceKurus: p.priceKurus,
      volume: p.volume,
      notes: p.notes,
      badge: p.badge,
      tone: p.tone,
      image: p.image,
      stock: p.stock,
    }));
    res.json(mapped);
  });

  app.get("/api/products/:slug", async (req, res) => {
    if (useDb() && (await checkDb())) {
      const p = await prisma!.product.findFirst({
        where: { OR: [{ slug: req.params.slug }, { id: req.params.slug }] },
      });
      if (!p) {
        res.status(404).json({ error: "Ürün bulunamadı" });
        return;
      }
      res.json({ ...p, price: Math.round(p.priceKurus / 100) });
      return;
    }
    const p = mem.products.find((x) => x.slug === req.params.slug || x.id === req.params.slug);
    if (!p) {
      res.status(404).json({ error: "Ürün bulunamadı" });
      return;
    }
    res.json({ ...p, price: Math.round(p.priceKurus / 100) });
  });

  // --- cart (guest via session cookie, user via JWT) ---
  const cartKey = (req: express.Request) => {
    const user = (req as express.Request & { user?: AuthUser }).user;
    if (user) return `user:${user.id}`;
    let sid = req.cookies?.["cart_sid"];
    return `guest:${sid ?? "anon"}`;
  };

  app.get("/api/cart", async (req, res) => {
    if (useDb() && (await checkDb())) {
      const user = (req as express.Request & { user?: AuthUser }).user;
      const items = await prisma!.cartItem.findMany({
        where: user ? { userId: user.id } : { sessionId: cartKey(req) },
        include: { product: true },
      });
      res.json(items.map((i: { product: { priceKurus: number } }) => ({ ...i, price: Math.round(i.product.priceKurus / 100) })));
      return;
    }
    const items = mem.carts.get(cartKey(req)) ?? [];
    const detailed = items.map((i) => ({ ...i, product: mem.products.find((p) => p.id === i.productId || p.slug === i.productId) }));
    res.json(detailed);
  });

  app.post("/api/cart", async (req, res) => {
    const parsed = cartAddSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Geçersiz sepet verisi" });
      return;
    }
    if (!req.cookies?.["cart_sid"]) {
      res.cookie("cart_sid", nanoid(), { maxAge: 365 * 24 * 3600 * 1000, path: "/" });
    }
    if (useDb() && (await checkDb())) {
      const user = (req as express.Request & { user?: AuthUser }).user;
      const product = await prisma!.product.findFirst({
        where: { OR: [{ id: parsed.data.productId }, { slug: parsed.data.productId }] },
      });
      if (!product) {
        res.status(404).json({ error: "Ürün bulunamadı" });
        return;
      }
      const item = await prisma!.cartItem.create({
        data: {
          productId: product.id,
          qty: parsed.data.qty,
          userId: user?.id,
          sessionId: user ? undefined : cartKey(req),
        },
        include: { product: true },
      });
      res.json(item);
      return;
    }
    const key = cartKey(req);
    const list = mem.carts.get(key) ?? [];
    list.push({ productId: parsed.data.productId, qty: parsed.data.qty });
    mem.carts.set(key, list);
    res.json({ ok: true, count: list.length });
  });

  app.delete("/api/cart/:index", async (req, res) => {
    if (useDb() && (await checkDb())) {
      try {
        await prisma!.cartItem.delete({ where: { id: req.params.index } });
      } catch {
        // ignore
      }
      res.json({ ok: true });
      return;
    }
    const key = cartKey(req);
    const list = mem.carts.get(key) ?? [];
    const idx = Number(req.params.index);
    if (!Number.isNaN(idx)) list.splice(idx, 1);
    else {
      const i = list.findIndex((x) => x.productId === req.params.index);
      if (i >= 0) list.splice(i, 1);
    }
    mem.carts.set(key, list);
    res.json({ ok: true });
  });

  // --- checkout -> order + stripe intent ---
  app.post("/api/orders/checkout", async (req, res) => {
    const parsed = checkoutSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Geçersiz sipariş" });
      return;
    }
    const { email, items, ...address } = parsed.data;
    const user = (req as express.Request & { user?: AuthUser }).user;

    const resolvePrice = async (productId: string) => {
      if (useDb() && (await checkDb())) {
        const p = await prisma!.product.findFirst({ where: { OR: [{ id: productId }, { slug: productId }] } });
        return p ? { id: p.id, priceKurus: p.priceKurus, stock: p.stock } : null;
      }
      const p = mem.products.find((x) => x.id === productId || x.slug === productId);
      return p ? { id: p.id, priceKurus: p.priceKurus, stock: p.stock } : null;
    };

    let total = 0;
    const lines: { productId: string; qty: number; unitPriceKurus: number }[] = [];
    for (const it of items) {
      const p = await resolvePrice(it.productId);
      if (!p) {
        res.status(404).json({ error: `Ürün bulunamadı: ${it.productId}` });
        return;
      }
      if (p.stock < it.qty) {
        res.status(400).json({ error: `Yetersiz stok: ${it.productId}` });
        return;
      }
      total += p.priceKurus * it.qty;
      lines.push({ productId: p.id, qty: it.qty, unitPriceKurus: p.priceKurus });
    }

    const orderId = nanoid();
    const intent = await createPaymentIntent(total, email, orderId);

    if (useDb() && (await checkDb())) {
      const order = await prisma!.order.create({
        data: {
          id: orderId,
          email,
          userId: user?.id,
          totalKurus: total,
          address: { ...address, name: parsed.data.name },
          stripePaymentId: intent.id,
          items: { create: lines },
        },
      });
      res.json({ orderId: order.id, totalKurus: total, clientSecret: intent.clientSecret, mock: intent.mock });
      return;
    }
    mem.orders.push({
      id: orderId,
      email,
      userId: user?.id,
      status: "PENDING",
      totalKurus: total,
      address: { ...address, name: parsed.data.name },
      items: lines,
      stripePaymentId: intent.id,
      createdAt: new Date().toISOString(),
    });
    res.json({ orderId, totalKurus: total, clientSecret: intent.clientSecret, mock: intent.mock });
  });

  app.get("/api/orders", requireAuth, async (req, res) => {
    const user = (req as express.Request & { user?: AuthUser }).user!;
    if (useDb() && (await checkDb())) {
      const orders = await prisma!.order.findMany({
        where: user.role === "ADMIN" ? {} : { userId: user.id },
        include: { items: true },
        orderBy: { createdAt: "desc" },
      });
      res.json(orders);
      return;
    }
    res.json(user.role === "ADMIN" ? mem.orders : mem.orders.filter((o) => o.userId === user.id || o.email === user.email));
  });

  // --- admin ---
  app.post("/api/admin/products", requireAuth, requireAdmin, async (req, res) => {
    const parsed = productSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message });
      return;
    }
    if (useDb() && (await checkDb())) {
      const p = await prisma!.product.upsert({
        where: { slug: parsed.data.slug },
        update: { ...parsed.data, badge: parsed.data.badge ?? undefined },
        create: { ...parsed.data, badge: parsed.data.badge ?? undefined },
      });
      res.json(p);
      return;
    }
    const existing = mem.products.findIndex((p) => p.slug === parsed.data.slug);
    const row = { id: existing >= 0 ? mem.products[existing].id : nanoid(), ...parsed.data, badge: parsed.data.badge ?? null };
    if (existing >= 0) mem.products[existing] = row;
    else mem.products.push(row);
    res.json(row);
  });

  app.put("/api/admin/products/:id", requireAuth, requireAdmin, async (req, res) => {
    if (useDb() && (await checkDb())) {
      const p = await prisma!.product.update({ where: { id: req.params.id }, data: req.body });
      res.json(p);
      return;
    }
    const i = mem.products.findIndex((p) => p.id === req.params.id || p.slug === req.params.id);
    if (i < 0) {
      res.status(404).json({ error: "Bulunamadı" });
      return;
    }
    mem.products[i] = { ...mem.products[i], ...req.body };
    res.json(mem.products[i]);
  });

  app.delete("/api/admin/products/:id", requireAuth, requireAdmin, async (req, res) => {
    if (useDb() && (await checkDb())) {
      await prisma!.product.update({ where: { id: req.params.id }, data: { active: false } });
      res.json({ ok: true });
      return;
    }
    const p = mem.products.find((x) => x.id === req.params.id || x.slug === req.params.id);
    if (p) p.active = false;
    res.json({ ok: true });
  });

  app.put("/api/admin/orders/:id", requireAuth, requireAdmin, async (req, res) => {
    const status = req.body.status as "PAID" | "SHIPPED" | "CANCELLED";
    if (!["PAID", "SHIPPED", "CANCELLED"].includes(status)) {
      res.status(400).json({ error: "Geçersiz durum" });
      return;
    }
    if (useDb() && (await checkDb())) {
      const o = await prisma!.order.update({ where: { id: req.params.id }, data: { status } });
      res.json(o);
      return;
    }
    const o = mem.orders.find((x) => x.id === req.params.id);
    if (!o) {
      res.status(404).json({ error: "Bulunamadı" });
      return;
    }
    o.status = status;
    res.json(o);
  });

  app.get("/api/debug/cookies", (req, res) => {
    res.json({ cookies: req.cookies, cookieName: COOKIE_NAME });
  });

  return app;
}
