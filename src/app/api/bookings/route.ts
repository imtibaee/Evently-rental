import { getCurrentUser, hasRole } from "@/lib/auth";
import { availableQuantity, rentalDays } from "@/lib/availability";
import { bodyOf, fail, messageOf, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@generated/prisma/client";
import { notify, notifyAdmins } from "@/lib/notifications";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in required.", 401);
  let where: Prisma.BookingWhereInput = {};
  if (user.role === "CUSTOMER") where.customerId = user.id;
  if (user.role === "PROVIDER") where.listing = { providerId: user.id };
  const bookings = await prisma.booking.findMany({
    where,
    include: {
      customer: { select: { id: true, name: true, email: true, phone: true } },
      listing: { include: { provider: { select: { id: true, name: true } }, category: true, images: true } },
      payments: { orderBy: { createdAt: "desc" } },
      customPackage: true
    },
    orderBy: { createdAt: "desc" }
  });
  return ok({ bookings });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!hasRole(user, "CUSTOMER")) return fail("Only customers can create rental bookings.", 403);
  try {
    const body = await bodyOf<{ listingId: string; startDate: string; endDate: string; quantity?: number }>(request);
    const startDate = new Date(body.startDate);
    const endDate = new Date(body.endDate);
    const quantity = Math.floor(Number(body.quantity || 1));
    if (!body.listingId || Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) return fail("Choose a valid listing and rental date range.");
    if (!Number.isInteger(quantity) || quantity < 1) return fail("Quantity must be at least 1.");
    const result = await prisma.$transaction(async (tx) => {
      const listing = await tx.listing.findUnique({ where: { id: body.listingId } });
      if (!listing || listing.status !== "APPROVED") throw new Error("This listing is not currently available.");
      if (listing.providerId === user!.id) throw new Error("You cannot book your own listing.");
      const remaining = await availableQuantity(tx, listing.id, startDate, endDate, listing.stockQuantity);
      if (quantity > remaining) throw new Error(`Only ${remaining} unit(s) are available for those dates.`);
      const totalCost = listing.pricePerDay * rentalDays(startDate, endDate) * quantity;
      const booking = await tx.booking.create({ data: {
        customerId: user!.id, listingId: listing.id, startDate, endDate, quantity, totalCost,
        status: "PENDING"
      } });
      return { booking, listing };
    });
    await notify(result.listing.providerId, "New rental request", `${user!.name} requested “${result.listing.title}”.`);
    await notifyAdmins("New rental booking", `A customer requested ${result.listing.title}.`);
    return ok({ booking: result.booking }, 201);
  } catch (error) { return fail(messageOf(error), 400); }
}
