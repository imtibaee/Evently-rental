import { getCurrentUser, hasRole } from "@/lib/auth";
import { bodyOf, fail, messageOf, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { notify } from "@/lib/notifications";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!hasRole(user, "ADMIN")) return fail("Admin access required.", 403);
  const { id } = await context.params;
  const payment = await prisma.payment.findUnique({ where: { id }, include: {
    booking: { include: { customer: true, listing: true } },
    eventBooking: { include: { customer: true, eventPackage: true } }
  } });
  if (!payment) return fail("Payment not found.", 404);
  try {
    const body = await bodyOf<{ status: string }>(request);
    if (body.status !== "REFUNDED") return fail("Admin can mark a recorded payment as Refunded.");
    if (payment.status !== "PAID") return fail("Only paid transactions can be refunded.");
    const updated = await prisma.payment.update({ where: { id }, data: { status: "REFUNDED" } });
    const customerId = payment.booking?.customerId || payment.eventBooking?.customerId;
    const providerId = payment.booking?.listing.providerId || payment.eventBooking?.eventPackage.providerId;
    if (customerId) await notify(customerId, "Payment refunded", `Your payment of ৳${payment.amount.toFixed(2)} was marked as refunded by the administrator.`);
    if (providerId) await notify(providerId, "Payment refund recorded", `A customer payment of ৳${payment.amount.toFixed(2)} was marked as refunded.`);
    return ok({ payment: updated });
  } catch (error) { return fail(messageOf(error), 400); }
}
