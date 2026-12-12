import { getCurrentUser, hasRole } from "@/lib/auth";
import { bodyOf, fail, messageOf, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { notify, notifyAdmins } from "@/lib/notifications";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in required.", 401);
  const where = user.role === "CUSTOMER" ? { customerId: user.id } : user.role === "PROVIDER" ? { eventPackage: { providerId: user.id } } : {};
  const bookings = await prisma.eventBooking.findMany({
    where,
    include: {
      customer: { select: { id: true, name: true, email: true, phone: true } },
      eventPackage: { include: { provider: { select: { id: true, name: true } } } },
      payments: { orderBy: { createdAt: "desc" } }
    },
    orderBy: { createdAt: "desc" }
  });
  return ok({ bookings });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!hasRole(user, "CUSTOMER")) return fail("Only customers can book an event package.", 403);
  try {
    const body = await bodyOf<{ packageId: string; eventDate: string }>(request);
    const eventDate = new Date(body.eventDate);
    if (!body.packageId || Number.isNaN(eventDate.getTime())) return fail("Choose a package and valid event date.");
    const eventPackage = await prisma.eventPackage.findUnique({ where: { id: body.packageId } });
    if (!eventPackage || !eventPackage.isActive) return fail("This event package is unavailable.");
    if (eventPackage.providerId === user!.id) return fail("You cannot book your own package.");
    const booking = await prisma.eventBooking.create({ data: {
      customerId: user!.id, packageId: eventPackage.id, eventDate,
      totalCost: eventPackage.basePrice, status: "PENDING"
    } });
    await notify(eventPackage.providerId, "New event package request", `${user!.name} requested “${eventPackage.name}”.`);
    await notifyAdmins("New event package booking", `A customer requested ${eventPackage.name}.`);
    return ok({ booking }, 201);
  } catch (error) { return fail(messageOf(error), 400); }
}
