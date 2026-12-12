import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { bodyOf, fail, messageOf, ok } from "@/lib/http";

export async function POST(request: Request) {
  try {
    const body = await bodyOf<{ email: string; password: string }>(request);
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (!email || !password) return fail("Email and password are required.");
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.password))) return fail("Incorrect email or password.", 401);
    if (!user.isActive) return fail("Your account is disabled. Contact the administrator.", 403);
    await createSession(user.id);
    return ok({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (error) { return fail(messageOf(error), 500); }
}
