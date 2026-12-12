import { getCurrentUser, hasRole } from "@/lib/auth";
import { fail, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!hasRole(user, "ADMIN")) return fail("Admin access required.", 403);
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, phone: true, address: true, isActive: true, createdAt: true },
    orderBy: { createdAt: "desc" }
  });
  return ok({ users });
}
