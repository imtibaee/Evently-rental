import type { BookingStatus } from "@generated/prisma/client";
import { getCurrentUser, hasRole } from "@/lib/auth";
import { bodyOf, fail, messageOf, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { notify } from "@/lib/notifications";

const allowed: BookingStatus[] = ["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"];

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in required.", 401);
  const { id } = await context.params;
  const booking = await prisma.eventBooking.findUnique({ where: { id }, include: { eventPackage: true } });
  if (!booking) return fail("Event booking not found.", 404);
  const isAdmin = hasRole(user, "ADMIN");
  const isProvider = hasRole(user, "PROVIDER") && booking.eventPackage.providerId === user.id;
  const isCustomer = hasRole(user, "CUSTOMER") && booking.customerId === user.id;
  if (!isAdmin && !isProvider && !isCustomer) return fail("You cannot update this booking.", 403);
  try {
    const body = await bodyOf<{ status: string }>(request);
    const status = body.status as BookingStatus;
    if (!allowed.includes(status)) return fail("Invalid booking status.");
    if (isCustomer && status !== "CANCELLED") return fail("Customers can only cancel their own booking.", 403);
    if (isProvider && !isAdmin && !["CONFIRMED", "COMPLETED", "CANCELLED"].includes(status)) return fail("Suppliers can confirm, complete or cancel a request.", 403);
    if (["COMPLETED", "CANCELLED"].includes(booking.status)) return fail("This booking is already closed.");
    if (status === "COMPLETED" && booking.status !== "CONFIRMED") return fail("Only confirmed bookings can be completed.");
    const updated = await prisma.eventBooking.update({ where: { id }, data: { status } });
    await notify(booking.customerId, "Event booking status changed", `Your “${booking.eventPackage.name}” booking is now ${status.toLowerCase()}.`);
    await notify(booking.eventPackage.providerId, "Event booking updated", `The booking for “${booking.eventPackage.name}” is now ${status.toLowerCase()}.`);
    return ok({ booking: updated });
  } catch (error) { return fail(messageOf(error), 400); }
}
