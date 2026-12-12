import { getCurrentUser, hasRole } from "@/lib/auth";
import { bodyOf, fail, messageOf, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { notify } from "@/lib/notifications";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in required.", 401);
  const { id } = await context.params;
  const existing = await prisma.listing.findUnique({ where: { id } });
  if (!existing) return fail("Listing not found.", 404);
  const isAdmin = hasRole(user, "ADMIN");
  const isOwner = hasRole(user, "PROVIDER") && existing.providerId === user.id;
  if (!isAdmin && !isOwner) return fail("You cannot edit this listing.", 403);
  try {
    const body = await bodyOf<Record<string, unknown>>(request);
    if (isAdmin && body.status) {
      const status = String(body.status);
      if (!["PENDING", "APPROVED", "REJECTED", "ARCHIVED"].includes(status)) return fail("Invalid listing status.");
      const listing = await prisma.listing.update({ where: { id }, data: { status: status as never } });
      await notify(existing.providerId, "Listing status updated", `“${existing.title}” is now ${status.toLowerCase()}.`);
      return ok({ listing });
    }
    if (isOwner) {
      const title = body.title === undefined ? existing.title : String(body.title).trim();
      const description = body.description === undefined ? existing.description : String(body.description).trim();
      const location = body.location === undefined ? existing.location : String(body.location).trim();
      const pricePerDay = body.pricePerDay === undefined ? existing.pricePerDay : Number(body.pricePerDay);
      const stockQuantity = body.stockQuantity === undefined ? existing.stockQuantity : Number(body.stockQuantity);
      const categoryId = body.categoryId === undefined ? existing.categoryId : String(body.categoryId);
      if (!title || !description || !location) return fail("Title, description and location are required.");
      if (!Number.isFinite(pricePerDay) || pricePerDay <= 0 || !Number.isInteger(stockQuantity) || stockQuantity < 1) return fail("Enter a valid price and stock quantity.");
      if (body.categoryId !== undefined && !(await prisma.category.findFirst({ where: { id: categoryId, isActive: true } }))) return fail("Choose an active category.");
      const listing = await prisma.listing.update({
        where: { id }, data: { title, description, categoryId, pricePerDay, stockQuantity, location, status: "PENDING" }
      });
      await notify(existing.providerId, "Listing updated", "Your changes were saved. The listing is pending review again.");
      return ok({ listing });
    }
    return fail("No permitted changes were provided.");
  } catch (error) { return fail(messageOf(error), 400); }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in required.", 401);
  const { id } = await context.params;
  const listing = await prisma.listing.findUnique({ where: { id } });
  if (!listing) return fail("Listing not found.", 404);
  if (!hasRole(user, "ADMIN") && !(hasRole(user, "PROVIDER") && listing.providerId === user.id)) return fail("You cannot remove this listing.", 403);
  try {
    const bookings = await prisma.booking.count({ where: { listingId: id, status: { in: ["PENDING", "CONFIRMED"] } } });
    if (bookings) {
      await prisma.listing.update({ where: { id }, data: { status: "ARCHIVED" } });
      return ok({ success: true, archived: true });
    }
    await prisma.listing.delete({ where: { id } });
    return ok({ success: true });
  } catch (error) { return fail(messageOf(error), 400); }
}
