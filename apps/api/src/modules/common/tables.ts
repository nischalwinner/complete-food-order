import { OrderStatus, Prisma, ReservationStatus, TableStatus } from "@prisma/client";

/** Marks a table free unless guests are still seated there or it has an open order. */
export async function releaseTable(tx: Prisma.TransactionClient, tableId: string): Promise<void> {
  const [openOrders, seated] = await Promise.all([
    tx.order.count({ where: { tableId, status: { in: [OrderStatus.NEW, OrderStatus.PREPARING, OrderStatus.READY] } } }),
    tx.reservation.count({ where: { tableId, deletedAt: null, status: ReservationStatus.SEATED } })
  ]);
  if (openOrders + seated === 0) {
    await tx.restaurantTable.update({ where: { id: tableId }, data: { status: TableStatus.AVAILABLE } });
  }
}
