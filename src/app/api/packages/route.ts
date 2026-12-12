import { getCurrentUser, hasRole } from "@/lib/auth";
import { bodyOf, fail, messageOf, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  const { searchParams } = new URL(request.url);
  const mine = searchParams.get("mine") === "1";
  const packages = await prisma.eventPackage.findMany({
    where: mine && hasRole(user, "PROVIDER") ? { providerId: user!.id } : { isActive: true },
    include: { provider: { select: { id: true, name: true, phone: true } } },
    orderBy: { createdAt: "desc" }
  });
  return ok({ packages });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!hasRole(user, "PROVIDER")) return fail("Only suppliers can create event packages.", 403);
  try {
    const body = await bodyOf<{ name: string; details: string; basePrice: number }>(request);
    const name = String(body.name || "").trim();
    const basePrice = Number(body.basePrice);
    if (!name || !body.details || !Number.isFinite(basePrice) || basePrice <= 0) return fail("Enter a package name, details and valid price.");
    const eventPackage = await prisma.eventPackage.create({ data: { providerId: user!.id, name, details: body.details, basePrice } });
    return ok({ package: eventPackage }, 201);
  } catch (error) { return fail(messageOf(error), 400); }
}
