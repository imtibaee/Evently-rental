import { getCurrentUser, hasRole } from "@/lib/auth";
import { bodyOf, fail, messageOf, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const categories = await prisma.category.findMany({ where: { isActive: true }, orderBy: { name: "asc" } });
  return ok({ categories });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!hasRole(user, "ADMIN")) return fail("Admin access required.", 403);
  try {
    const body = await bodyOf<{ name: string; description?: string }>(request);
    const name = String(body.name || "").trim();
    if (name.length < 2) return fail("Category name is required.");
    const category = await prisma.category.create({ data: { name, description: body.description || null } });
    return ok({ category }, 201);
  } catch (error) { return fail(messageOf(error), 400); }
}
