import { getCurrentUser } from "@/lib/auth";
import { bodyOf, fail, messageOf, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in required.", 401);
  try {
    const body = await bodyOf<{ name?: string; phone?: string; address?: string }>(request);
    const updated = await prisma.user.update({ where: { id: user.id }, data: {
      ...(body.name !== undefined ? { name: String(body.name).trim() } : {}),
      ...(body.phone !== undefined ? { phone: String(body.phone).trim() } : {}),
      ...(body.address !== undefined ? { address: String(body.address).trim() } : {})
    }, select: { id: true, name: true, email: true, role: true, phone: true, address: true, isActive: true } });
    return ok({ user: updated });
  } catch (error) { return fail(messageOf(error), 400); }
}
