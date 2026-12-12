import { getCurrentUser, hasRole } from "@/lib/auth";
import { bodyOf, fail, messageOf, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { notify } from "@/lib/notifications";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const listingId = searchParams.get("listingId");
  const reviews = await prisma.review.findMany({
    where: listingId ? { listingId } : {},
    include: { customer: { select: { id: true, name: true } }, listing: { select: { id: true, title: true, providerId: true } } },
    orderBy: { createdAt: "desc" }
  });
  return ok({ reviews });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!hasRole(user, "CUSTOMER")) return fail("Only customers can submit reviews.", 403);
  try {
    const body = await bodyOf<{ listingId: string; rating: number; comment: string }>(request);
    const rating = Number(body.rating);
    if (!body.listingId || !Number.isInteger(rating) || rating < 1 || rating > 5 || !String(body.comment || "").trim()) return fail("Select a 1–5 star rating and write a comment.");
    const completed = await prisma.booking.findFirst({ where: { customerId: user!.id, listingId: body.listingId, status: "COMPLETED" } });
    if (!completed) return fail("You can review a listing after a completed booking.");
    const review = await prisma.review.create({ data: { customerId: user!.id, listingId: body.listingId, rating, comment: body.comment.trim() } });
    const listing = await prisma.listing.findUnique({ where: { id: body.listingId } });
    if (listing) await notify(listing.providerId, "New customer review", `${user!.name} left a ${rating}-star review for ${listing.title}.`);
    return ok({ review }, 201);
  } catch (error) { return fail(messageOf(error), 400); }
}
