import { cookies } from "next/headers";
import { prisma } from "./prisma";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { AdminRole } from "@prisma/client";

const JWT_SECRET = process.env.BETTER_AUTH_SECRET || "fallback-secret";
const COOKIE_NAME = "bangkok_days_admin_token";

interface AdminPayload {
  id: string;
  email: string;
  role: AdminRole;
  name: string;
}

export async function loginAdmin(email: string, password: string) {
  const admin = await prisma.adminUser.findUnique({ where: { email } });

  if (!admin || !admin.isActive) {
    return null;
  }

  const isValid = await bcrypt.compare(password, admin.passwordHash);
  if (!isValid) {
    return null;
  }

  // Update last login
  await prisma.adminUser.update({
    where: { id: admin.id },
    data: { lastLoginAt: new Date() },
  });

  const payload: AdminPayload = {
    id: admin.id,
    email: admin.email,
    role: admin.role,
    name: admin.name,
  };

  const token = jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });

  return { token, admin: payload };
}

export async function getAdminSession(): Promise<AdminPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token) return null;

  try {
    const payload = jwt.verify(token, JWT_SECRET) as AdminPayload;

    // Verify admin still exists and is active
    const admin = await prisma.adminUser.findUnique({
      where: { id: payload.id },
    });

    if (!admin || !admin.isActive) return null;

    return {
      id: admin.id,
      email: admin.email,
      role: admin.role,
      name: admin.name,
    };
  } catch {
    return null;
  }
}

export function requireRole(
  admin: AdminPayload | null,
  ...roles: AdminRole[]
): admin is AdminPayload {
  if (!admin) return false;
  return roles.length === 0 || roles.includes(admin.role);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export { COOKIE_NAME };
