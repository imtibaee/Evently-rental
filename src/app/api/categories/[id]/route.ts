import { getCurrentUser, hasRole } from "@/lib/auth";
import { bodyOf, fail, messageOf, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!hasRole(user, "ADMIN")) return fail("Admin access required.", 403);
  const { id } = await context.params;
  try {
    const body = await bodyOf<{ name?: string; description?: string; isActive?: boolean }>(request);
    const name = body.name === undefined ? undefined : String(body.name).trim();
    if (name !== undefined && name.length < 2) return fail("Category name must contain at least 2 characters.");
    const category = await prisma.category.update({ where: { id }, data: {
      ...(name !== undefined ? { name } : {}),
      ...(body.description !== undefined ? { description: body.description } : {}),
      ...(body.isActive !== undefined ? { isActive: Boolean(body.isActive) } : {})
    } });
    return ok({ category });
  } catch (error) { return fail(messageOf(error), 400); }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!hasRole(user, "ADMIN")) return fail("Admin access required.", 403);
  const { id } = await context.params;
  try {
    const category = await prisma.category.findUnique({ where: { id }, include: { listings: { select: { id: true } } } });
    if (!category) return fail("Category not found.", 404);
    if (category.listings.length) {
      await prisma.category.update({ where: { id }, data: { isActive: false } });
      return ok({ success: true, archived: true });
    }
    await prisma.category.delete({ where: { id } });
    return ok({ success: true });
  } catch (error) { return fail(messageOf(error), 400); }
}
