import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1).max(80).optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const productSchema = z.object({
  slug: z.string().min(1),
  name: z.string().min(1),
  collection: z.string().min(1),
  priceKurus: z.number().int().positive(),
  volume: z.string().min(1),
  notes: z.string().min(1),
  badge: z.string().optional().nullable(),
  tone: z.string().default("#d88424"),
  image: z.string().url(),
  stock: z.number().int().nonnegative().default(50),
  active: z.boolean().default(true),
});

export const cartAddSchema = z.object({
  productId: z.string().min(1),
  qty: z.number().int().min(1).max(99).default(1),
});

export const checkoutSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1),
  phone: z.string().optional().default(""),
  city: z.string().min(1),
  address: z.string().min(5),
  items: z
    .array(z.object({ productId: z.string(), qty: z.number().int().min(1) }))
    .min(1),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
