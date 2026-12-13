const mockPrisma: any = { $transaction: jest.fn() };

jest.mock('../config/prisma', () => ({
  __esModule: true,
  default: mockPrisma,
}));

import { BookingService } from '../services/booking.service';

describe('BookingService', () => {
  let service: BookingService;
  let tx: any;
  const futureEvent = () => ({
    id: 7,
    eventCode: 'MUSIC-27',
    name: 'Live Music',
    venue: 'City Arena',
    category: 'concert',
    dateTime: new Date(Date.now() + 86_400_000),
    ticketPrice: 500,
    seatsAvailable: 8,
    totalSeats: 10,
  });

  beforeEach(() => {
    jest.clearAllMocks();
    service = new BookingService();
    tx = {
      event: {
        findUnique: jest.fn(),
        updateMany: jest.fn(),
        update: jest.fn(),
      },
      booking: {
        create: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn(),
        updateMany: jest.fn(),
      },
    };
    mockPrisma.$transaction.mockImplementation((callback: (client: any) => unknown) => callback(tx));
  });

  it('rejects zero, negative and fractional ticket quantities', async () => {
    await expect(service.book(1, 7, 0)).rejects.toThrow('whole number');
    await expect(service.book(1, 7, -1)).rejects.toThrow('whole number');
    await expect(service.book(1, 7, 1.5)).rejects.toThrow('whole number');
    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects booking for a missing event', async () => {
    tx.event.findUnique.mockResolvedValue(null);
    await expect(service.book(1, 999, 1)).rejects.toThrow('Event not found');
  });

  it('rejects booking for an event that has already started', async () => {
    tx.event.findUnique.mockResolvedValue({ ...futureEvent(), dateTime: new Date(Date.now() - 1000) });
    await expect(service.book(1, 7, 1)).rejects.toThrow('already started');
    expect(tx.event.updateMany).not.toHaveBeenCalled();
  });

  it('does not create a booking when the atomic seat reservation fails', async () => {
    tx.event.findUnique
      .mockResolvedValueOnce(futureEvent())
      .mockResolvedValueOnce({ ...futureEvent(), seatsAvailable: 1 });
    tx.event.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.book(1, 7, 2)).rejects.toThrow('Not enough seats available');
    expect(tx.booking.create).not.toHaveBeenCalled();
  });

  it('reserves seats atomically and stores the booking price snapshot', async () => {
    const event = futureEvent();
    tx.event.findUnique
      .mockResolvedValueOnce(event)
      .mockResolvedValueOnce({ ...event, seatsAvailable: 6 });
    tx.event.updateMany.mockResolvedValue({ count: 1 });
    tx.booking.create.mockResolvedValue({
      id: 11,
      userId: 1,
      eventId: 7,
      tickets: 2,
      totalPrice: 1000,
      status: 'confirmed',
      bookedAt: new Date(),
      cancelledAt: null,
      event,
    });

    const result = await service.book(1, 7, 2);

    expect(tx.event.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ id: 7, seatsAvailable: { gte: 2 } }),
      data: { seatsAvailable: { decrement: 2 } },
    }));
    expect(tx.booking.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ userId: 1, eventId: 7, tickets: 2, totalPrice: 1000 }),
    }));
    expect(result.total_price).toBe(1000);
    expect(result.event.seats_available).toBe(6);
  });

  it('rejects cancellation by a user who does not own the booking', async () => {
    tx.booking.findUnique.mockResolvedValue({
      id: 11, userId: 2, eventId: 7, tickets: 2, status: 'confirmed',
      event: futureEvent(),
    });
    await expect(service.cancel(1, 11)).rejects.toThrow('own bookings');
    expect(tx.booking.updateMany).not.toHaveBeenCalled();
  });

  it('rejects cancelling an already-cancelled booking', async () => {
    tx.booking.findUnique.mockResolvedValue({
      id: 11, userId: 1, eventId: 7, tickets: 2, status: 'cancelled',
      event: futureEvent(),
    });
    await expect(service.cancel(1, 11)).rejects.toThrow('already cancelled');
    expect(tx.event.update).not.toHaveBeenCalled();
  });

  it('rejects cancellation after the event starts', async () => {
    tx.booking.findUnique.mockResolvedValue({
      id: 11, userId: 1, eventId: 7, tickets: 2, status: 'confirmed',
      event: { ...futureEvent(), dateTime: new Date(Date.now() - 1000) },
    });
    await expect(service.cancel(1, 11)).rejects.toThrow('after the event has started');
    expect(tx.event.update).not.toHaveBeenCalled();
  });

  it('transitions the booking once and restores the seats', async () => {
    const event = futureEvent();
    tx.booking.findUnique
      .mockResolvedValueOnce({
        id: 11, userId: 1, eventId: 7, tickets: 2, totalPrice: 1000,
        status: 'confirmed', bookedAt: new Date(), cancelledAt: null, event,
      })
      .mockResolvedValueOnce({
        id: 11, userId: 1, eventId: 7, tickets: 2, totalPrice: 1000,
        status: 'cancelled', bookedAt: new Date(), cancelledAt: new Date(),
        event: { ...event, seatsAvailable: 10 },
      });
    tx.booking.updateMany.mockResolvedValue({ count: 1 });
    tx.event.update.mockResolvedValue({ ...event, seatsAvailable: 10 });

    const result = await service.cancel(1, 11);

    expect(tx.booking.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 11, userId: 1, status: 'confirmed' },
      data: expect.objectContaining({ status: 'cancelled' }),
    }));
    expect(tx.event.update).toHaveBeenCalledWith({
      where: { id: 7 },
      data: { seatsAvailable: { increment: 2 } },
    });
    expect(result.status).toBe('cancelled');
  });
});
