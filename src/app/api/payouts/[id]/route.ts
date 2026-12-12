import type { PayoutStatus } from "@generated/prisma/client";
import { getCurrentUser, hasRole } from "@/lib/auth";
import { bodyOf, fail, messageOf, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { notify } from "@/lib/notifications";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!hasRole(user, "ADMIN")) return fail("Admin access required.", 403);
  const { id } = await context.params;
  const existing = await prisma.payoutRequest.findUnique({ where: { id } });
  if (!existing) return fail("Payout request not found.", 404);
  try {
    const body = await bodyOf<{ status: string; adminNote?: string }>(request);
    const status = body.status as PayoutStatus;
    if (!["APPROVED", "REJECTED", "PAID"].includes(status)) return fail("Choose Approved, Rejected or Paid.");
    if (status === "PAID" && existing.status !== "APPROVED") return fail("Approve a payout before marking it as paid.");
    const payout = await prisma.payoutRequest.update({ where: { id }, data: { status, adminNote: body.adminNote || null } });
    await notify(existing.providerId, "Payout request updated", `Your payout request of ৳${existing.amount.toFixed(2)} is now ${status.toLowerCase()}.`);
    return ok({ payout });
  } catch (error) { return fail(messageOf(error), 400); }
}
