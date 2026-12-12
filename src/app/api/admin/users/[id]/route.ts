
import { getCurrentUser, hasRole } from "@/lib/auth";
import { bodyOf, fail, messageOf, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { notify } from "@/lib/notifications";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const admin = await getCurrentUser();

  if (!hasRole(admin, "ADMIN")) {
    return fail("Admin access required.", 403);
  }

  const { id } = await context.params;

  if (id === admin!.id) {
    return fail("You cannot change your own admin account here.", 403);
  }

  try {
    const body = await bodyOf<{ isActive?: boolean; role?: string }>(request);

    if (body.role !== undefined) {
      return fail("Role changes are not allowed.", 403);
    }

    if (typeof body.isActive !== "boolean") {
      return fail("A valid account status is required.");
    }

    const user = await prisma.user.update({
      where: { id },
      data: { isActive: body.isActive },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true
      }
    });

    await notify(
      user.id,
      "Account status updated",
      `Your account has been ${user.isActive ? "activated" : "disabled"} by an administrator.`
    );

    return ok({ user });
  } catch (error) {
    return fail(messageOf(error), 400);
  }
}
