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
  const booking = await prisma.booking.findUnique({ where: { id }, include: { listing: true } });
  if (!booking) return fail("Booking not found.", 404);
  const isAdmin = hasRole(user, "ADMIN");
  const isProvider = hasRole(user, "PROVIDER") && booking.listing.providerId === user.id;
  const isCustomer = hasRole(user, "CUSTOMER") && booking.customerId === user.id;
  if (!isAdmin && !isProvider && !isCustomer) return fail("You cannot update this booking.", 403);
  try {
    const body = await bodyOf<{ status: string }>(request);
    const status = body.status as BookingStatus;
    if (!allowed.includes(status)) return fail("Invalid booking status.");
    if (isCustomer && status !== "CANCELLED") return fail("Customers can only cancel their own bookings.", 403);
    if (isProvider && !isAdmin && !["CONFIRMED", "COMPLETED", "CANCELLED"].includes(status)) return fail("Suppliers can confirm, complete or cancel a request.", 403);
    if (booking.status === "COMPLETED" || booking.status === "CANCELLED") return fail("This booking is already closed.");
    if (status === "COMPLETED" && booking.status !== "CONFIRMED") return fail("Only confirmed bookings can be completed.");
    const updated = await prisma.booking.update({ where: { id }, data: { status } });
    await notify(booking.customerId, "Booking status changed", `Your booking for “${booking.listing.title}” is now ${status.toLowerCase()}.`);
    if (booking.listing.providerId !== user.id) await notify(booking.listing.providerId, "Booking updated", `The booking for “${booking.listing.title}” is now ${status.toLowerCase()}.`);
    return ok({ booking: updated });
  } catch (error) { return fail(messageOf(error), 400); }
}
