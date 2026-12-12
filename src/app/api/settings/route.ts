import { getCurrentUser, hasRole } from "@/lib/auth";
import { bodyOf, fail, messageOf, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const setting = await prisma.siteSetting.findUnique({ where: { key: "commissionPercent" } });
  return ok({ commissionPercent: Number(setting?.value ?? "10") });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!hasRole(user, "ADMIN")) return fail("Admin access required.", 403);
  try {
    const body = await bodyOf<{ commissionPercent: number }>(request);
    const percent = Number(body.commissionPercent);
    if (!Number.isFinite(percent) || percent < 0 || percent > 50) return fail("Commission must be between 0% and 50%.");
    await prisma.siteSetting.upsert({
      where: { key: "commissionPercent" },
      update: { value: String(percent) },
      create: { key: "commissionPercent", value: String(percent) }
    });
    return ok({ commissionPercent: percent });
  } catch (error) { return fail(messageOf(error), 400); }
}
