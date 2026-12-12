import { getCurrentUser } from "@/lib/auth";
import { fail, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in required.", 401);
  const [categories, listings, packages, notifications] = await Promise.all([
    prisma.category.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    prisma.listing.findMany({
      where: { status: "APPROVED" }, include: {
        category: true, provider: { select: { id: true, name: true, phone: true, address: true } },
        images: true, itemDetails: true, vehicleDetails: true, serviceDetails: true,
        reviews: { select: { rating: true } }
      }, orderBy: { createdAt: "desc" }
    }),
    prisma.eventPackage.findMany({ where: { isActive: true }, include: { provider: { select: { id: true, name: true, phone: true } } }, orderBy: { createdAt: "desc" } }),
    prisma.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 30 })
  ]);
  const common = {
    user, categories,
    listings: listings.map((listing) => ({
      ...listing,
      averageRating: listing.reviews.length ? listing.reviews.reduce((sum, review) => sum + review.rating, 0) / listing.reviews.length : 0,
      reviewCount: listing.reviews.length
    })),
    packages, notifications
  };

  if (user.role === "ADMIN") {
    const [users, allCategories, allListings, bookings, eventBookings, payouts, payments, settings, topListings] = await Promise.all([
      prisma.user.findMany({ select: { id: true, name: true, email: true, role: true, phone: true, address: true, isActive: true, createdAt: true }, orderBy: { createdAt: "desc" } }),
      prisma.category.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { listings: true } } } }),
      prisma.listing.findMany({
  include: {
    category: true,
    provider: { select: { id: true, name: true } },
    images: true,
    itemDetails: true,
    vehicleDetails: true,
    serviceDetails: true
  },
  orderBy: { createdAt: "desc" }
}),
      prisma.booking.findMany({ include: { customer: { select: { id: true, name: true, email: true } }, listing: { include: { provider: { select: { id: true, name: true } }, category: true, images: true } }, payments: true }, orderBy: { createdAt: "desc" } }),
      prisma.eventBooking.findMany({ include: { customer: { select: { id: true, name: true, email: true } }, eventPackage: { include: { provider: { select: { id: true, name: true } } } }, payments: true }, orderBy: { createdAt: "desc" } }),
      prisma.payoutRequest.findMany({ include: { provider: { select: { id: true, name: true, email: true } } }, orderBy: { createdAt: "desc" } }),
      prisma.payment.findMany({
        include: {
          booking: {
            include: {
              customer: { select: { id: true, name: true } },
              listing: { include: { provider: { select: { id: true, name: true } } } }
            }
          },
          eventBooking: {
            include: {
              customer: { select: { id: true, name: true } },
              eventPackage: { include: { provider: { select: { id: true, name: true } } } }
            }
          }
        },
        orderBy: { createdAt: "desc" }
      }),
      prisma.siteSetting.findUnique({ where: { key: "commissionPercent" } }),
      prisma.listing.findMany({ take: 5, include: { _count: { select: { bookings: true } }, category: true }, orderBy: { bookings: { _count: "desc" } } })
    ]);
    return ok({ ...common, users, allCategories, allListings, bookings, eventBookings, payouts, payments,
      settings: { commissionPercent: Number(settings?.value ?? "10") },
      stats: {
        users: users.length, providers: users.filter((item) => item.role === "PROVIDER").length,
        customers: users.filter((item) => item.role === "CUSTOMER").length,
        listings: allListings.length, pendingListings: allListings.filter((item) => item.status === "PENDING").length,
        bookings: bookings.length, pendingBookings: bookings.filter((item) => item.status === "PENDING").length,
        eventBookings: eventBookings.length, revenue: payments.filter((item) => item.status === "PAID").reduce((sum, item) => sum + item.amount, 0),
        pendingPayouts: payouts.filter((item) => item.status === "PENDING").length, topListings
      }
    });
  }

  if (user.role === "PROVIDER") {
    const [myListings, myPackages, bookings, eventBookings, payouts, reviews, rentalPayments, packagePayments, allPaid] = await Promise.all([
      prisma.listing.findMany({ where: { providerId: user.id }, include: { category: true, images: true, itemDetails: true, vehicleDetails: true, serviceDetails: true }, orderBy: { createdAt: "desc" } }),
      prisma.eventPackage.findMany({ where: { providerId: user.id }, orderBy: { createdAt: "desc" } }),
      prisma.booking.findMany({ where: { listing: { providerId: user.id } }, include: { customer: { select: { id: true, name: true, email: true, phone: true } }, listing: { include: { category: true, images: true } }, payments: true }, orderBy: { createdAt: "desc" } }),
      prisma.eventBooking.findMany({ where: { eventPackage: { providerId: user.id } }, include: { customer: { select: { id: true, name: true, email: true } }, eventPackage: true, payments: true }, orderBy: { createdAt: "desc" } }),
      prisma.payoutRequest.findMany({ where: { providerId: user.id }, orderBy: { createdAt: "desc" } }),
      prisma.review.findMany({ where: { listing: { providerId: user.id } }, include: { customer: { select: { name: true } }, listing: { select: { title: true } } }, orderBy: { createdAt: "desc" } }),
      prisma.payment.findMany({ where: { status: "PAID", booking: { listing: { providerId: user.id } } } }),
      prisma.payment.findMany({ where: { status: "PAID", eventBooking: { eventPackage: { providerId: user.id } } } }),
      prisma.siteSetting.findUnique({ where: { key: "commissionPercent" } })
    ]);
    const gross = [...rentalPayments, ...packagePayments].reduce((sum, item) => sum + item.amount, 0);
    const commissionPercent = Number(allPaid?.value ?? "10");
    const net = gross * (1 - commissionPercent / 100);
    const reserved = payouts.filter((item) => ["PENDING", "APPROVED", "PAID"].includes(item.status)).reduce((sum, item) => sum + item.amount, 0);
    return ok({ ...common, myListings, myPackages, bookings, eventBookings, payouts, reviews,
      earnings: { gross, net, reserved, available: Math.max(0, net - reserved), commissionPercent },
      stats: { listings: myListings.length, pendingListings: myListings.filter((item) => item.status === "PENDING").length,
        bookings: bookings.length + eventBookings.length, pendingBookings: bookings.filter((item) => item.status === "PENDING").length + eventBookings.filter((item) => item.status === "PENDING").length,
        gross, net, reviews: reviews.length }
    });
  }

  const [bookings, eventBookings, wishlist, myReviews, messages] = await Promise.all([
    prisma.booking.findMany({ where: { customerId: user.id }, include: { listing: { include: { provider: { select: { id: true, name: true } }, category: true, images: true } }, payments: true, customPackage: true }, orderBy: { createdAt: "desc" } }),
    prisma.eventBooking.findMany({ where: { customerId: user.id }, include: { eventPackage: { include: { provider: { select: { id: true, name: true } } } }, payments: true }, orderBy: { createdAt: "desc" } }),
    prisma.wishlist.findMany({ where: { userId: user.id }, include: { listing: { include: { category: true, provider: { select: { id: true, name: true } }, images: true } } }, orderBy: { createdAt: "desc" } }),
    prisma.review.findMany({ where: { customerId: user.id }, include: { listing: { select: { id: true, title: true } } }, orderBy: { createdAt: "desc" } }),
    prisma.message.findMany({ where: { OR: [{ senderId: user.id }, { recipientId: user.id }] }, include: { sender: { select: { id: true, name: true } }, recipient: { select: { id: true, name: true } } }, orderBy: { createdAt: "desc" }, take: 15 })
  ]);
  return ok({ ...common, bookings, eventBookings, wishlist, myReviews, recentMessages: messages,
    stats: { bookings: bookings.length + eventBookings.length, pendingBookings: bookings.filter((item) => item.status === "PENDING").length + eventBookings.filter((item) => item.status === "PENDING").length, wishlist: wishlist.length, reviews: myReviews.length }
  });
}
