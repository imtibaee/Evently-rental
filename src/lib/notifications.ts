import { prisma } from "@/lib/prisma";

export async function notify(userId: string, title: string, message: string) {
  await prisma.notification.create({ data: { userId, title, message } });
}

export async function notifyAdmins(title: string, message: string) {
  const admins = await prisma.user.findMany({ where: { role: "ADMIN", isActive: true }, select: { id: true } });
  if (admins.length) {
    await prisma.notification.createMany({ data: admins.map((admin) => ({ userId: admin.id, title, message })) });
  }
}
