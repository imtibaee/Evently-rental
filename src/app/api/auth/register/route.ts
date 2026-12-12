import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { bodyOf, fail, messageOf, ok } from "@/lib/http";

export async function POST(request: Request) {
  try {
    const body = await bodyOf<{ name: string; email: string; password: string; role: string; phone?: string; address?: string }>(request);
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const role = body.role === "PROVIDER" ? "PROVIDER" : "CUSTOMER";
    if (name.length < 2 || !email || !email.includes("@")) return fail("Enter a valid name and email address.");
    if (password.length < 6) return fail("Password must contain at least 6 characters.");
    if (await prisma.user.findUnique({ where: { email } })) return fail("This email is already registered.", 409);
    const user = await prisma.user.create({
      data: { name, email, password: await bcrypt.hash(password, 10), role, phone: body.phone || null, address: body.address || null }
    });
    await createSession(user.id);
    return ok({ user: { id: user.id, name: user.name, email: user.email, role: user.role } }, 201);
  } catch (error) { return fail(messageOf(error), 500); }
}
