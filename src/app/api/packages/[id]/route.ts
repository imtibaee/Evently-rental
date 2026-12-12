import { getCurrentUser, hasRole } from "@/lib/auth";
import { bodyOf, fail, messageOf, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in required.", 401);
  const { id } = await context.params;
  const existing = await prisma.eventPackage.findUnique({ where: { id } });
  if (!existing) return fail("Package not found.", 404);
  if (!hasRole(user, "ADMIN") && !(hasRole(user, "PROVIDER") && existing.providerId === user.id)) return fail("You cannot update this package.", 403);
  try {
    const body = await bodyOf<{ name?: string; details?: string; basePrice?: number; isActive?: boolean }>(request);
    const name = body.name === undefined ? undefined : String(body.name).trim();
    const details = body.details === undefined ? undefined : String(body.details).trim();
    const basePrice = body.basePrice === undefined ? undefined : Number(body.basePrice);
    if (name !== undefined && !name) return fail("Package name is required.");
    if (details !== undefined && !details) return fail("Package details are required.");
    if (basePrice !== undefined && (!Number.isFinite(basePrice) || basePrice <= 0)) return fail("Enter a valid package price.");
    const eventPackage = await prisma.eventPackage.update({ where: { id }, data: {
      ...(name !== undefined ? { name } : {}),
      ...(details !== undefined ? { details } : {}),
      ...(basePrice !== undefined ? { basePrice } : {}),
      ...(body.isActive !== undefined ? { isActive: Boolean(body.isActive) } : {})
    } });
    return ok({ package: eventPackage });
  } catch (error) { return fail(messageOf(error), 400); }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in required.", 401);
  const { id } = await context.params;
  const existing = await prisma.eventPackage.findUnique({ where: { id } });
  if (!existing) return fail("Package not found.", 404);
  if (!hasRole(user, "ADMIN") && !(hasRole(user, "PROVIDER") && existing.providerId === user.id)) return fail("You cannot remove this package.", 403);
  try {
    const count = await prisma.eventBooking.count({ where: { packageId: id, status: { in: ["PENDING", "CONFIRMED"] } } });
    if (count) await prisma.eventPackage.update({ where: { id }, data: { isActive: false } });
    else await prisma.eventPackage.delete({ where: { id } });
    return ok({ success: true, archived: count > 0 });
  } catch (error) { return fail(messageOf(error), 400); }
}
