import { BookingStatus } from "@generated/prisma/client";
import type { Prisma } from "@generated/prisma/client";

const activeStatuses: BookingStatus[] = ["PENDING", "CONFIRMED"];

export async function availableQuantity(
  tx: Prisma.TransactionClient,
  listingId: string,
  startDate: Date,
  endDate: Date,
  stockQuantity: number
) {
  const overlaps = await tx.booking.findMany({
    where: {
      listingId,
      status: { in: activeStatuses },
      startDate: { lt: endDate },
      endDate: { gt: startDate }
    },
    select: { quantity: true }
  });
  const reserved = overlaps.reduce((sum, item) => sum + item.quantity, 0);
  return Math.max(0, stockQuantity - reserved);
}

export function rentalDays(startDate: Date, endDate: Date) {
  return Math.max(1, Math.ceil((endDate.getTime() - startDate.getTime()) / 86_400_000));
}
