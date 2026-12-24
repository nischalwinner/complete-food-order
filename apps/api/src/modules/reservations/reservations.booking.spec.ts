import { ConflictException } from "@nestjs/common";
import { EmailsService } from "../emails/emails.service";
import { PrismaService } from "../prisma/prisma.service";
import { AuthUserContext } from "../auth/types";
import { ReservationsService } from "./reservations.service";

const ctx: AuthUserContext = {
  sub: "owner",
  email: "owner@example.com",
  globalRole: "RESTAURANT_OWNER",
  restaurantIds: ["r1"],
  branchIds: []
};
const sixPm = new Date("2027-01-10T18:00:00.000Z");
const ninePm = new Date("2027-01-10T21:00:00.000Z");
const booking = {
  id: "mine",
  restaurantId: "r1",
  branchId: null,
  tableId: "t1",
  reservationDate: ninePm,
  durationMinutes: 90,
  status: "PENDING"
};

function setup(current: object, others: object[]) {
  const reservation = {
    findFirst: jest.fn().mockResolvedValue(current),
    findUniqueOrThrow: jest.fn().mockResolvedValue(current),
    findMany: jest.fn().mockResolvedValue(others),
    create: jest.fn().mockResolvedValue(current),
    update: jest.fn().mockResolvedValue(current)
  };
  const prisma = {
    reservation,
    restaurantTable: { findFirst: jest.fn().mockResolvedValue({ id: "t1", branchId: null }) },
    restaurant: { findUnique: jest.fn().mockResolvedValue(null) },
    $queryRaw: jest.fn().mockResolvedValue([{ tableId: "t1" }]),
    $transaction: (run: (tx: unknown) => unknown) => run(prisma)
  };
  return { service: new ReservationsService(prisma as unknown as PrismaService, { notify: jest.fn() } as unknown as EmailsService), reservation };
}

describe("ReservationsService booking rules", () => {
  const taken = [{ reservationDate: sixPm, durationMinutes: 90 }];
  const request = { restaurantId: "r1", customerName: "Guest", partySize: 2, reservationTime: sixPm.toISOString() };

  it("rejects a new booking on a table that is taken", async () => {
    const { service, reservation } = setup(booking, taken);
    await expect(service.createReservation({ ...request, tableId: "t1" }, ctx)).rejects.toThrow(ConflictException);
    expect(reservation.create).not.toHaveBeenCalled();
  });

  it("accepts a booking without a table even when other bookings overlap", async () => {
    const { service, reservation } = setup(booking, taken);
    await service.createReservation(request, ctx);
    expect(reservation.create).toHaveBeenCalled();
  });

  it("rejects moving a booking into a taken slot", async () => {
    const { service, reservation } = setup(booking, taken);
    await expect(service.updateReservation("mine", { reservationTime: sixPm.toISOString() }, ctx)).rejects.toThrow(
      ConflictException
    );
    expect(reservation.update).not.toHaveBeenCalled();
  });

  it("rejects reactivating a cancelled booking whose slot was taken", async () => {
    const { service } = setup({ ...booking, status: "CANCELLED", reservationDate: sixPm }, taken);
    await expect(service.updateReservation("mine", { status: "CONFIRMED" }, ctx)).rejects.toThrow(ConflictException);
  });

  it("allows a status change that does not claim a new slot", async () => {
    const { service, reservation } = setup(booking, taken);
    await service.updateReservation("mine", { status: "CONFIRMED" }, ctx);
    expect(reservation.update).toHaveBeenCalled();
  });
});
