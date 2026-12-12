import { getCurrentUser, hasRole } from "@/lib/auth";
import { bodyOf, fail, messageOf, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { notify, notifyAdmins } from "@/lib/notifications";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!hasRole(user, "CUSTOMER")) return fail("Only customers can make payments.", 403);
  try {
    const body = await bodyOf<{ bookingId?: string; eventBookingId?: string; amount: number; method: string; transactionRef?: string }>(request);
    const amount = Number(body.amount);
    const method = String(body.method || "");
    if (!Number.isFinite(amount) || amount <= 0 || !["bKash", "Nagad", "Card", "Cash"].includes(method)) return fail("Enter a valid amount and payment method.");
    if (Boolean(body.bookingId) === Boolean(body.eventBookingId)) return fail("Select exactly one booking to pay for.");
    let bookingTotal = 0;
    let paidSoFar = 0;
    let providerId = "";
    let customerId = "";
    if (body.bookingId) {
      const booking = await prisma.booking.findUnique({ where: { id: body.bookingId }, include: { listing: true, payments: true } });
      if (!booking || booking.customerId !== user!.id) return fail("Booking not found.", 404);
      if (booking.status !== "CONFIRMED") return fail("The supplier must confirm the booking before payment.");
      bookingTotal = booking.totalCost;
      paidSoFar = booking.payments.filter((payment) => payment.status === "PAID").reduce((sum, payment) => sum + payment.amount, 0);
      providerId = booking.listing.providerId;
      customerId = booking.customerId;
    } else {
      const booking = await prisma.eventBooking.findUnique({ where: { id: body.eventBookingId! }, include: { eventPackage: true, payments: true } });
      if (!booking || booking.customerId !== user!.id) return fail("Event booking not found.", 404);
      if (booking.status !== "CONFIRMED") return fail("The supplier must confirm the booking before payment.");
      bookingTotal = booking.totalCost;
      paidSoFar = booking.payments.filter((payment) => payment.status === "PAID").reduce((sum, payment) => sum + payment.amount, 0);
      providerId = booking.eventPackage.providerId;
      customerId = booking.customerId;
    }
    const outstanding = Math.max(0, bookingTotal - paidSoFar);
    if (amount > outstanding + 0.001) return fail(`The remaining amount is ৳${outstanding.toFixed(2)}.`);
    const payment = await prisma.payment.create({ data: {
      bookingId: body.bookingId || null,
      eventBookingId: body.eventBookingId || null,
      amount, method, status: "PAID", transactionRef: body.transactionRef || `DEMO-${Date.now()}`
    } });
    await notify(providerId, "Payment recorded", `${user!.name} recorded a payment of ৳${amount.toFixed(2)}.`);
    await notify(customerId, "Payment successful (demo)", `A demo payment of ৳${amount.toFixed(2)} has been recorded.`);
    await notifyAdmins("Payment recorded", `A payment of ৳${amount.toFixed(2)} was recorded.`);
    return ok({ payment, demo: true }, 201);
  } catch (error) { return fail(messageOf(error), 400); }
}
