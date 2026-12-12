import { getCurrentUser } from "@/lib/auth";
import { bodyOf, fail, messageOf, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in required.", 401);
  const notifications = await prisma.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100 });
  return ok({ notifications });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in required.", 401);
  try {
    const body = await bodyOf<{ id?: string; all?: boolean }>(request);
    if (body.all) await prisma.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } });
    else if (body.id) await prisma.notification.updateMany({ where: { id: body.id, userId: user.id }, data: { readAt: new Date() } });
    else return fail("Choose a notification to mark as read.");
    return ok({ success: true });
  } catch (error) { return fail(messageOf(error), 400); }
}
