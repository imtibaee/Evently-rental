import { getCurrentUser, hasRole } from "@/lib/auth";
import { bodyOf, fail, messageOf, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { notifyAdmins } from "@/lib/notifications";

async function providerBalance(providerId: string) {
  const [bookingPayments, eventPayments, payouts, setting] = await Promise.all([
    prisma.payment.findMany({ where: { status: "PAID", booking: { listing: { providerId } } } }),
    prisma.payment.findMany({ where: { status: "PAID", eventBooking: { eventPackage: { providerId } } } }),
    prisma.payoutRequest.findMany({ where: { providerId, status: { in: ["PENDING", "APPROVED", "PAID"] } } }),
    prisma.siteSetting.findUnique({ where: { key: "commissionPercent" } })
  ]);
  const gross = [...bookingPayments, ...eventPayments].reduce((sum, payment) => sum + payment.amount, 0);
  const commission = Math.min(50, Math.max(0, Number(setting?.value ?? "10"))) / 100;
  const net = gross * (1 - commission);
  const reserved = payouts.reduce((sum, payout) => sum + payout.amount, 0);
  return { gross, net, reserved, available: Math.max(0, net - reserved), commissionPercent: commission * 100 };
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in required.", 401);
  if (user.role === "ADMIN") {
    const payouts = await prisma.payoutRequest.findMany({ include: { provider: { select: { id: true, name: true, email: true, phone: true } } }, orderBy: { createdAt: "desc" } });
    return ok({ payouts });
  }
  if (!hasRole(user, "PROVIDER")) return fail("Supplier access required.", 403);
  const [payouts, balance] = await Promise.all([
    prisma.payoutRequest.findMany({ where: { providerId: user.id }, orderBy: { createdAt: "desc" } }),
    providerBalance(user.id)
  ]);
  return ok({ payouts, balance });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!hasRole(user, "PROVIDER")) return fail("Only suppliers can request payouts.", 403);
  try {
    const body = await bodyOf<{ amount: number; method: string; accountInfo: string }>(request);
    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0 || !body.method || !String(body.accountInfo || "").trim()) return fail("Enter a valid amount, payout method and account details.");
    const balance = await providerBalance(user!.id);
    if (amount > balance.available + 0.001) return fail(`Your available balance is ৳${balance.available.toFixed(2)}.`);
    const payout = await prisma.payoutRequest.create({ data: {
      providerId: user!.id, amount, method: body.method, accountInfo: String(body.accountInfo).trim()
    } });
    await notifyAdmins("Supplier payout request", `${user!.name} requested a payout of ৳${amount.toFixed(2)}.`);
    return ok({ payout, balance: await providerBalance(user!.id) }, 201);
  } catch (error) { return fail(messageOf(error), 400); }
}
