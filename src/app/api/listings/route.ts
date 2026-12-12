import { getCurrentUser, hasRole } from "@/lib/auth";
import { bodyOf, fail, messageOf, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@generated/prisma/client";
import { notify, notifyAdmins } from "@/lib/notifications";

const listingInclude = {
  category: true,
  provider: { select: { id: true, name: true, phone: true, address: true } },
  images: true,
  itemDetails: true,
  vehicleDetails: true,
  serviceDetails: true,
  reviews: { select: { rating: true } }
};

export async function GET(request: Request) {
  const user = await getCurrentUser();
  const { searchParams } = new URL(request.url);
  const mine = searchParams.get("mine") === "1";
  const all = searchParams.get("all") === "1";
  const categoryId = searchParams.get("categoryId");
  const search = searchParams.get("q")?.trim();
  const where: Prisma.ListingWhereInput = {};
  if (hasRole(user, "ADMIN") && all) {
    // Admin intentionally sees every listing status.
  } else if (mine && hasRole(user, "PROVIDER")) {
    where.providerId = user!.id;
  } else {
    where.status = "APPROVED";
  }
  if (categoryId) where.categoryId = categoryId;
  if (search) where.OR = [
    { title: { contains: search } }, { description: { contains: search } },
    { location: { contains: search } }, { category: { name: { contains: search } } }
  ];
  const listings = await prisma.listing.findMany({
    where,
    include: listingInclude,
    orderBy: { createdAt: "desc" }
  });
  return ok({ listings: listings.map((listing) => ({
    ...listing,
    averageRating: listing.reviews.length ? listing.reviews.reduce((sum, review) => sum + review.rating, 0) / listing.reviews.length : 0,
    reviewCount: listing.reviews.length
  })) });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!hasRole(user, "PROVIDER")) return fail("Only suppliers can create listings.", 403);
  try {
    const body = await bodyOf<{
      title: string; description: string; categoryId: string; listingType: "ITEM" | "VEHICLE" | "SERVICE";
      pricePerDay: number; stockQuantity: number; location: string; imageUrl?: string; imageUrls?: string;
      brand?: string; model?: string; condition?: string; seats?: number; driverIncluded?: boolean;
      experienceYears?: number; certification?: string;
    }>(request);
    const title = String(body.title || "").trim();
    const pricePerDay = Number(body.pricePerDay);
    const stockQuantity = Number(body.stockQuantity);
    if (!title || !body.description || !body.categoryId || !body.location) return fail("Complete all required listing fields.");
    if (!Number.isFinite(pricePerDay) || pricePerDay <= 0 || !Number.isInteger(stockQuantity) || stockQuantity < 1) return fail("Enter a valid price and stock quantity.");
    const category = await prisma.category.findFirst({ where: { id: body.categoryId, isActive: true } });
    if (!category) return fail("Choose an active category.");
    const listing = await prisma.listing.create({
      data: {
        providerId: user!.id, categoryId: body.categoryId, title,
        description: String(body.description).trim(), listingType: body.listingType,
        pricePerDay, stockQuantity, location: String(body.location).trim(), status: "PENDING",
        images: (() => {
          const urls = [body.imageUrl, ...(body.imageUrls || "").split(/[\n,]+/)].map((url) => String(url || "").trim()).filter((url) => /^https?:\/\//i.test(url));
          return urls.length ? { create: [...new Set(urls)].map((imageUrl) => ({ imageUrl })) } : undefined;
        })(),
        itemDetails: body.listingType === "ITEM" ? { create: { brand: body.brand, model: body.model, condition: body.condition } } : undefined,
        vehicleDetails: body.listingType === "VEHICLE" ? { create: { seats: body.seats ? Number(body.seats) : null, driverIncluded: Boolean(body.driverIncluded) } } : undefined,
        serviceDetails: body.listingType === "SERVICE" ? { create: { experienceYears: body.experienceYears ? Number(body.experienceYears) : null, certification: body.certification } } : undefined
      }, include: listingInclude
    });
    await notifyAdmins("Listing awaiting review", `${user!.name} submitted “${listing.title}” for approval.`);
    await notify(user!.id, "Listing submitted", "Your listing is pending administrator approval.");
    return ok({ listing }, 201);
  } catch (error) { return fail(messageOf(error), 400); }
}
