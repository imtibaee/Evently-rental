import { getCurrentUser, hasRole } from "@/lib/auth";
import { fail, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!hasRole(user, "ADMIN")) return fail("Admin access required.", 403);
  const [users, providers, customers, listings, pendingListings, bookings, pendingBookings, eventBookings, payments, pendingPayouts, recentBookings, topListings] = await Promise.all([
    prisma.user.count(), prisma.user.count({ where: { role: "PROVIDER" } }), prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.listing.count(), prisma.listing.count({ where: { status: "PENDING" } }),
    prisma.booking.count(), prisma.booking.count({ where: { status: "PENDING" } }),
    prisma.eventBooking.count(), prisma.payment.findMany({ where: { status: "PAID" }, select: { amount: true } }),
    prisma.payoutRequest.count({ where: { status: "PENDING" } }),
    prisma.booking.findMany({ take: 6, orderBy: { createdAt: "desc" }, include: { customer: { select: { name: true } }, listing: { select: { title: true } } } }),
    prisma.listing.findMany({ take: 5, include: { _count: { select: { bookings: true } } }, orderBy: { bookings: { _count: "desc" } } })
  ]);
  return ok({ stats: {
    users, providers, customers, listings, pendingListings, bookings, pendingBookings, eventBookings,
    revenue: payments.reduce((sum, payment) => sum + payment.amount, 0), pendingPayouts,
    recentBookings, topListings
  } });
}
