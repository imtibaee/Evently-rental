import { getCurrentUser, hasRole } from "@/lib/auth";
import { availableQuantity, rentalDays } from "@/lib/availability";
import { bodyOf, fail, messageOf, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { notify, notifyAdmins } from "@/lib/notifications";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!hasRole(user, "CUSTOMER")) return fail("Only customers can build a custom package.", 403);
  try {
    const body = await bodyOf<{ title: string; listingIds: string[]; startDate: string; endDate: string }>(request);
    const title = String(body.title || "My event package").trim();
    const listingIds = [...new Set((body.listingIds || []).filter(Boolean))];
    const startDate = new Date(body.startDate);
    const endDate = new Date(body.endDate);
    if (listingIds.length < 2) return fail("Choose at least two listings for a custom package.");
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) return fail("Choose valid rental dates.");
    const result = await prisma.$transaction(async (tx) => {
      const listings = await tx.listing.findMany({ where: { id: { in: listingIds }, status: "APPROVED" } });
      if (listings.length !== listingIds.length) throw new Error("One or more selected listings are no longer available.");
      for (const listing of listings) {
        if (listing.providerId === user!.id) throw new Error("You cannot add your own listing to your custom package.");
        const remaining = await availableQuantity(tx, listing.id, startDate, endDate, listing.stockQuantity);
        if (remaining < 1) throw new Error(`${listing.title} is unavailable for those dates.`);
      }
      const totalCost = listings.reduce((sum, listing) => sum + listing.pricePerDay * rentalDays(startDate, endDate), 0);
      const customPackage = await tx.customPackage.create({ data: { customerId: user!.id, title, eventDate: startDate } });
      const createdBookings = [];
      for (const listing of listings) {
        const booking = await tx.booking.create({ data: {
          customerId: user!.id, listingId: listing.id, customPackageId: customPackage.id,
          startDate, endDate, quantity: 1, totalCost: listing.pricePerDay * rentalDays(startDate, endDate), status: "PENDING"
        } });
        createdBookings.push({ booking, providerId: listing.providerId, title: listing.title });
      }
      return { customPackage, createdBookings, totalCost };
    });
    for (const item of result.createdBookings) await notify(item.providerId, "Custom package request", `${user!.name} requested ${item.title} as part of “${title}”.`);
    await notifyAdmins("Custom package created", `${user!.name} created “${title}” with ${result.createdBookings.length} supplier requests.`);
    return ok({ customPackage: result.customPackage, bookingsCreated: result.createdBookings.length, totalCost: result.totalCost }, 201);
  } catch (error) { return fail(messageOf(error), 400); }
}
