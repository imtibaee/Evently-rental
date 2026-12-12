import { prisma } from "@/lib/prisma";
import { availableQuantity } from "@/lib/availability";
import { fail, ok } from "@/lib/http";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const listingId = searchParams.get("listingId");
  const start = new Date(searchParams.get("startDate") || "");
  const end = new Date(searchParams.get("endDate") || "");
  if (!listingId || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) return fail("Choose valid rental dates.");
  const listing = await prisma.listing.findUnique({ where: { id: listingId } });
  if (!listing || listing.status !== "APPROVED") return fail("Listing is not available.", 404);
  const remaining = await availableQuantity(prisma, listingId, start, end, listing.stockQuantity);
  return ok({ available: remaining > 0, remaining, stockQuantity: listing.stockQuantity });
}
