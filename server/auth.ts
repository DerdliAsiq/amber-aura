import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { COOKIE_NAME } from "@shared/const.js";

export type AuthUser = { id: string; email: string; role: "USER" | "ADMIN"; name?: string };

function secret() {
  return process.env.JWT_SECRET ?? "dev-secret-change-me-min-32-chars!!";
}

export function signToken(user: AuthUser) {
  return jwt.sign(user, secret(), { expiresIn: "7d" });
}

export function setAuthCookie(res: Response, token: string) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 7 * 24 * 3600 * 1000,
    path: "/",
  });
}

export function clearAuthCookie(res: Response) {
  res.clearCookie(COOKIE_NAME, { path: "/" });
}

export function authOptional(req: Request, _res: Response, next: NextFunction) {
  const token = req.cookies?.[COOKIE_NAME];
  if (token) {
    try {
      (req as Request & { user?: AuthUser }).user = jwt.verify(token, secret()) as AuthUser;
    } catch {
      // ignore
    }
  }
  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const user = (req as Request & { user?: AuthUser }).user;
  if (!user) {
    res.status(401).json({ error: "Giriş gerekli" });
    return;
  }
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const user = (req as Request & { user?: AuthUser }).user;
  if (!user || user.role !== "ADMIN") {
    res.status(403).json({ error: "Admin yetkisi gerekli" });
    return;
  }
  next();
}
