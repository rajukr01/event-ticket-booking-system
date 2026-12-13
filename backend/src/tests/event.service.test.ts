const mockPrisma: any = {
  $transaction: jest.fn(),
  event: {
    create: jest.fn(),
    findUnique: jest.fn(),
    findMany: jest.fn(),
    findFirst: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
    delete: jest.fn(),
  },
  booking: { count: jest.fn() },
};

jest.mock('../config/prisma', () => ({
  __esModule: true,
  default: mockPrisma,
}));

import { EventService } from '../services/event.service';

describe('EventService', () => {
  let service: EventService;
  const validEvent = {
    eventCode: 'TECH-2027',
    name: 'Tech Conference',
    venue: 'Convention Centre',
    category: 'conference',
    dateTime: new Date(Date.now() + 86_400_000),
    ticketPrice: 1200,
    seatsAvailable: 100,
    totalSeats: 100,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new EventService();
    const tx = {
      event: mockPrisma.event,
      booking: mockPrisma.booking,
    };
    mockPrisma.$transaction.mockImplementation((callback: (client: any) => unknown) => callback(tx));
  });

  it('normalizes event codes and category when creating an event', async () => {
    mockPrisma.event.create.mockImplementation(async ({ data }: { data: any }) => ({
      id: 1, ...data, createdAt: new Date(), updatedAt: new Date(),
    }));

    const result = await service.create({ ...validEvent, eventCode: ' tech-2027 ', category: ' Conference ' });

    expect(mockPrisma.event.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ eventCode: 'TECH-2027', category: 'conference' }),
    });
    expect(result.event_code).toBe('TECH-2027');
  });

  it('rejects unsupported event categories', async () => {
    await expect(service.create({ ...validEvent, category: 'wedding' })).rejects.toThrow('category must be one of');
    expect(mockPrisma.event.create).not.toHaveBeenCalled();
  });

  it('rejects invalid ticket prices and seat quantities', async () => {
    await expect(service.create({ ...validEvent, ticketPrice: 0 })).rejects.toThrow('positive number');
    await expect(service.create({ ...validEvent, seatsAvailable: 1.5 })).rejects.toThrow('whole number');
    await expect(service.create({ ...validEvent, totalSeats: 50 })).rejects.toThrow('cannot be less');
  });

  it('translates a database unique constraint error into a clear event-code error', async () => {
    mockPrisma.event.create.mockRejectedValue({ code: 'P2002' });
    await expect(service.create(validEvent)).rejects.toThrow('Event code already exists');
  });

  it('rejects an inverted date range', async () => {
    await expect(service.search({
      dateFrom: '2027-12-31T00:00:00.000Z',
      dateTo: '2027-01-01T00:00:00.000Z',
    })).rejects.toThrow('date_from cannot be later');
  });

  it('rejects an inverted price range', async () => {
    await expect(service.search({ priceMin: 1000, priceMax: 100 })).rejects.toThrow('price_min cannot be greater');
  });

  it('applies date and price filters to upcoming events', async () => {
    mockPrisma.event.findMany.mockResolvedValue([]);
    await service.search({ dateFrom: '2027-01-01', priceMin: 100, priceMax: 500 });

    expect(mockPrisma.event.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        dateTime: expect.objectContaining({ gt: expect.any(Date), gte: expect.any(Date) }),
        ticketPrice: { gte: 100, lte: 500 },
      }),
      orderBy: { dateTime: 'asc' },
    }));
  });



  it('translates duplicate event-code errors during an update', async () => {
    const current = {
      id: 4, ...validEvent, eventCode: 'TECH-2027',
      createdAt: new Date(), updatedAt: new Date(),
    };
    mockPrisma.event.findUnique.mockResolvedValue(current);
    mockPrisma.event.updateMany.mockRejectedValue({ code: 'P2002' });

    await expect(service.update(4, { eventCode: 'DUPLICATE' })).rejects.toThrow('Event code already exists');
  });

  it('prevents an administrator from reducing capacity below tickets already booked', async () => {
    const current = {
      id: 4, ...validEvent, eventCode: 'TECH-2027',
      totalSeats: 100, seatsAvailable: 60,
      createdAt: new Date(), updatedAt: new Date(),
    };
    mockPrisma.event.findUnique.mockResolvedValue(current);

    await expect(service.update(4, { totalSeats: 30 })).rejects.toThrow('cannot be lower than the number of tickets already booked');
    expect(mockPrisma.event.updateMany).not.toHaveBeenCalled();
  });

  it('rejects stale admin updates when event inventory changed concurrently', async () => {
    const current = {
      id: 4, ...validEvent, eventCode: 'TECH-2027',
      createdAt: new Date(), updatedAt: new Date(),
    };
    mockPrisma.event.findUnique.mockResolvedValue(current);
    mockPrisma.event.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.update(4, { name: 'Updated name' })).rejects.toThrow('Event changed while you were editing it');
  });

  it('does not delete events that have booking history', async () => {
    mockPrisma.event.findUnique.mockResolvedValue({ id: 4 });
    mockPrisma.booking.count.mockResolvedValue(1);

    await expect(service.delete(4)).rejects.toThrow('booking history');
    expect(mockPrisma.event.delete).not.toHaveBeenCalled();
  });

  it('adds seats using atomic increments', async () => {
    mockPrisma.event.findUnique.mockResolvedValue({ id: 4 });
    mockPrisma.event.update.mockResolvedValue({
      id: 4, eventCode: 'X', name: 'X', venue: 'X', category: 'concert',
      dateTime: new Date(Date.now() + 10000), ticketPrice: 100,
      seatsAvailable: 15, totalSeats: 25, createdAt: new Date(), updatedAt: new Date(),
    });

    await service.addSeats(4, 5);

    expect(mockPrisma.event.update).toHaveBeenCalledWith({
      where: { id: 4 },
      data: { seatsAvailable: { increment: 5 }, totalSeats: { increment: 5 } },
    });
  });
});
