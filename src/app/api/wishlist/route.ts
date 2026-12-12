import { getCurrentUser, hasRole } from "@/lib/auth";
import { bodyOf, fail, messageOf, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!hasRole(user, "CUSTOMER")) return fail("Customer access required.", 403);
  const items = await prisma.wishlist.findMany({ where: { userId: user!.id }, include: {
    listing: { include: { category: true, provider: { select: { id: true, name: true } }, images: true, reviews: { select: { rating: true } } } }
  }, orderBy: { createdAt: "desc" } });
  return ok({ items });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!hasRole(user, "CUSTOMER")) return fail("Customer access required.", 403);
  try {
    const body = await bodyOf<{ listingId: string }>(request);
    const listing = await prisma.listing.findFirst({ where: { id: body.listingId, status: "APPROVED" } });
    if (!listing) return fail("Listing not found.", 404);
    const existing = await prisma.wishlist.findUnique({ where: { userId_listingId: { userId: user!.id, listingId: listing.id } } });
    if (existing) {
      await prisma.wishlist.delete({ where: { id: existing.id } });
      return ok({ saved: false });
    }
    await prisma.wishlist.create({ data: { userId: user!.id, listingId: listing.id } });
    return ok({ saved: true });
  } catch (error) { return fail(messageOf(error), 400); }
}
