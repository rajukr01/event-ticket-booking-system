import prisma from '../config/prisma';

type BookingWithEvent = {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  status: string;
  bookedAt: Date;
  cancelledAt: Date | null;
  event: {
    id: number;
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: Date;
    ticketPrice: number;
    seatsAvailable: number;
    totalSeats: number;
  };
};

export class BookingService {
  async book(userId: number, eventId: number, tickets: number) {
    if (!Number.isSafeInteger(tickets) || tickets < 1) {
      throw new Error('tickets must be a whole number of at least 1');
    }

    return prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event) throw new Error('Event not found');

      if (new Date(event.dateTime).getTime() <= Date.now()) {
        throw new Error('Cannot book tickets for an event that has already started');
      }

      // Atomic conditional decrement: concurrent requests cannot oversell the event.
      const reservation = await tx.event.updateMany({
        where: { id: eventId, seatsAvailable: { gte: tickets }, dateTime: { gt: new Date() } },
        data: { seatsAvailable: { decrement: tickets } },
      });

      if (reservation.count !== 1) {
        const latestEvent = await tx.event.findUnique({ where: { id: eventId } });
        if (!latestEvent) throw new Error('Event not found');
        if (new Date(latestEvent.dateTime).getTime() <= Date.now()) {
          throw new Error('Cannot book tickets for an event that has already started');
        }
        throw new Error(
          `Not enough seats available. Requested: ${tickets}, Available: ${latestEvent.seatsAvailable}`,
        );
      }

      const totalPrice = Number((Number(event.ticketPrice) * tickets).toFixed(2));
      const booking = await tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice,
          status: 'confirmed',
        },
        include: { event: true },
      });

      const updatedEvent = await tx.event.findUnique({ where: { id: eventId } });
      return this.toResponse({
        ...booking,
        event: updatedEvent ?? booking.event,
      });
    });
  }

  async listForUser(userId: number) {
    const bookings = await prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
    return bookings.map((booking) => this.toResponse(booking));
  }

  async cancel(userId: number, bookingId: number) {
    if (!Number.isSafeInteger(bookingId) || bookingId < 1) {
      throw new Error('Invalid booking ID');
    }

    return prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });

      if (!booking) throw new Error('Booking not found');
      if (booking.userId !== userId) {
        throw new Error('You can only cancel your own bookings');
      }
      if (booking.status !== 'confirmed') {
        throw new Error('Booking is already cancelled');
      }
      if (new Date(booking.event.dateTime).getTime() <= Date.now()) {
        throw new Error('Cannot cancel a booking after the event has started');
      }

      // Conditional status transition makes cancellation idempotency-safe under concurrency.
      const transition = await tx.booking.updateMany({
        where: { id: bookingId, userId, status: 'confirmed' },
        data: { status: 'cancelled', cancelledAt: new Date() },
      });

      if (transition.count !== 1) {
        throw new Error('Booking is already cancelled');
      }

      await tx.event.update({
        where: { id: booking.eventId },
        data: { seatsAvailable: { increment: booking.tickets } },
      });

      const updated = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });
      if (!updated) throw new Error('Booking not found after cancellation');

      return this.toResponse(updated);
    });
  }

  private toResponse(booking: BookingWithEvent) {
    const now = new Date();
    const eventDate = new Date(booking.event.dateTime);

    return {
      id: booking.id,
      user_id: booking.userId,
      event_id: booking.eventId,
      tickets: booking.tickets,
      total_price: booking.totalPrice,
      status: booking.status,
      booked_at: booking.bookedAt,
      cancelled_at: booking.cancelledAt,
      event: {
        id: booking.event.id,
        event_code: booking.event.eventCode,
        name: booking.event.name,
        venue: booking.event.venue,
        category: booking.event.category,
        date_time: booking.event.dateTime,
        ticket_price: booking.event.ticketPrice,
        seats_available: booking.event.seatsAvailable,
        is_past: eventDate.getTime() <= now.getTime(),
        is_sold_out: booking.event.seatsAvailable <= 0,
      },
    };
  }
}
