import prisma from '../config/prisma';

const ALLOWED_CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'other'];

export interface CreateEventDto {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  description?: string;
  dateTime: string | Date;
  ticketPrice: number;
  seatsAvailable: number;
  totalSeats: number;
}

export interface UpdateEventDto {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  description?: string;
  dateTime?: string | Date;
  ticketPrice?: number;
  seatsAvailable?: number;
  totalSeats?: number;
}

export interface SearchParams {
  name?: string;
  venue?: string;
  category?: string;
  dateFrom?: string;
  dateTo?: string;
  priceMin?: number;
  priceMax?: number;
}

function assertNonEmpty(value: string, field: string): void {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`${field} is required`);
  }
}

function assertValidDate(value: string | Date): Date {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) throw new Error('date_time must be a valid date');
  return parsed;
}

function assertPositivePrice(price: number): void {
  if (!Number.isFinite(price) || price <= 0) {
    throw new Error('ticket_price must be a positive number');
  }
}

function assertNonNegativeInteger(value: number, field: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`${field} must be a whole number greater than or equal to 0`);
  }
}

function normalizeUniqueError(error: unknown): never {
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === 'P2002'
  ) {
    throw new Error('Event code already exists');
  }
  throw error;
}

function toResponse(event: any) {
  const now = new Date();
  const dateTime = new Date(event.dateTime);
  return {
    id: event.id,
    event_code: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    description: event.description,
    date_time: event.dateTime,
    ticket_price: event.ticketPrice,
    seats_available: event.seatsAvailable,
    total_seats: event.totalSeats,
    created_at: event.createdAt,
    updated_at: event.updatedAt,
    is_past: dateTime.getTime() <= now.getTime(),
    is_sold_out: event.seatsAvailable <= 0,
  };
}

export class EventService {
  async create(data: CreateEventDto) {
    assertNonEmpty(data.eventCode, 'event_code');
    assertNonEmpty(data.name, 'name');
    assertNonEmpty(data.venue, 'venue');
    assertNonEmpty(data.category, 'category');

    const code = data.eventCode.trim().toUpperCase();
    const category = data.category.toLowerCase().trim();
    if (!ALLOWED_CATEGORIES.includes(category)) {
      throw new Error(`category must be one of: ${ALLOWED_CATEGORIES.join(', ')}`);
    }

    assertValidDate(data.dateTime);
    assertPositivePrice(data.ticketPrice);
    assertNonNegativeInteger(data.seatsAvailable, 'seats_available');
    assertNonNegativeInteger(data.totalSeats, 'total_seats');
    if (data.totalSeats < 1 || data.totalSeats < data.seatsAvailable) {
      throw new Error('total_seats must be at least 1 and cannot be less than seats_available');
    }

    try {
      const event = await prisma.event.create({
        data: {
          eventCode: code,
          name: data.name.trim(),
          venue: data.venue.trim(),
          category,
          description: data.description?.trim() || undefined,
          dateTime: new Date(data.dateTime),
          ticketPrice: data.ticketPrice,
          seatsAvailable: data.seatsAvailable,
          totalSeats: data.totalSeats,
        },
      });
      return toResponse(event);
    } catch (error) {
      return normalizeUniqueError(error);
    }
  }

  async listUpcoming() {
    const events = await prisma.event.findMany({
      where: { dateTime: { gt: new Date() } },
      orderBy: { dateTime: 'asc' },
    });
    return events.map(toResponse);
  }

  async search(params: SearchParams) {
    const where: Record<string, any> = { dateTime: { gt: new Date() } };

    if (params.name?.trim()) where.name = { contains: params.name.trim() };
    if (params.venue?.trim()) where.venue = { contains: params.venue.trim() };
    if (params.category?.trim()) {
      const category = params.category.trim().toLowerCase();
      if (!ALLOWED_CATEGORIES.includes(category)) {
        throw new Error(`category must be one of: ${ALLOWED_CATEGORIES.join(', ')}`);
      }
      where.category = category;
    }

    if (params.dateFrom || params.dateTo) {
      const dateFilter: Record<string, Date> = {};
      if (params.dateFrom) dateFilter.gte = assertValidDate(params.dateFrom);
      if (params.dateTo) dateFilter.lte = assertValidDate(params.dateTo);
      if (dateFilter.gte && dateFilter.lte && dateFilter.gte > dateFilter.lte) {
        throw new Error('date_from cannot be later than date_to');
      }
      where.dateTime = { ...where.dateTime, ...dateFilter };
    }

    if (params.priceMin !== undefined || params.priceMax !== undefined) {
      const min = params.priceMin;
      const max = params.priceMax;
      if (min !== undefined && (!Number.isFinite(min) || min < 0)) {
        throw new Error('price_min must be a non-negative number');
      }
      if (max !== undefined && (!Number.isFinite(max) || max < 0)) {
        throw new Error('price_max must be a non-negative number');
      }
      if (min !== undefined && max !== undefined && min > max) {
        throw new Error('price_min cannot be greater than price_max');
      }
      where.ticketPrice = {
        ...(min !== undefined ? { gte: min } : {}),
        ...(max !== undefined ? { lte: max } : {}),
      };
    }

    const events = await prisma.event.findMany({
      where,
      orderBy: { dateTime: 'asc' },
    });
    return events.map(toResponse);
  }

  async getById(id: number) {
    if (!Number.isSafeInteger(id) || id < 1) throw new Error('Invalid event ID');
    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) throw new Error('Event not found');
    return toResponse(event);
  }


  async update(id: number, data: UpdateEventDto) {
    if (!Number.isSafeInteger(id) || id < 1) throw new Error('Invalid event ID');

    return prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({ where: { id } });
      if (!event) throw new Error('Event not found');

      const updateData: Record<string, any> = {};
      if (data.eventCode !== undefined) {
        assertNonEmpty(data.eventCode, 'event_code');
        updateData.eventCode = data.eventCode.trim().toUpperCase();
      }
      if (data.name !== undefined) {
        assertNonEmpty(data.name, 'name');
        updateData.name = data.name.trim();
      }
      if (data.venue !== undefined) {
        assertNonEmpty(data.venue, 'venue');
        updateData.venue = data.venue.trim();
      }
      if (data.category !== undefined) {
        const category = data.category.toLowerCase().trim();
        if (!ALLOWED_CATEGORIES.includes(category)) {
          throw new Error(`category must be one of: ${ALLOWED_CATEGORIES.join(', ')}`);
        }
        updateData.category = category;
      }
      if (data.description !== undefined) updateData.description = data.description.trim();
      if (data.dateTime !== undefined) updateData.dateTime = assertValidDate(data.dateTime);
      if (data.ticketPrice !== undefined) {
        assertPositivePrice(data.ticketPrice);
        updateData.ticketPrice = data.ticketPrice;
      }

      // Preserve already-booked capacity when an administrator changes event capacity.
      const alreadyBooked = event.totalSeats - event.seatsAvailable;
      const nextTotal = data.totalSeats ?? event.totalSeats;
      const nextAvailable =
        data.seatsAvailable ?? (data.totalSeats !== undefined ? nextTotal - alreadyBooked : event.seatsAvailable);

      assertNonNegativeInteger(nextTotal, 'total_seats');
      if (nextTotal < 1 || nextTotal < alreadyBooked) {
        throw new Error('Seat capacity cannot be lower than the number of tickets already booked');
      }
      assertNonNegativeInteger(nextAvailable, 'seats_available');
      if (nextAvailable > nextTotal - alreadyBooked) {
        throw new Error('Seat capacity cannot be lower than the number of tickets already booked');
      }
      if (data.totalSeats !== undefined || data.seatsAvailable !== undefined) {
        updateData.totalSeats = nextTotal;
        updateData.seatsAvailable = nextAvailable;
      }

      if (Object.keys(updateData).length === 0) {
        throw new Error('At least one event field must be provided for update');
      }

      // Compare the version and inventory values read above. A concurrent booking or
      // admin update changes updatedAt/seat counts, so stale writes are rejected.
      try {
        const changed = await tx.event.updateMany({
          where: {
            id,
            updatedAt: event.updatedAt,
            seatsAvailable: event.seatsAvailable,
            totalSeats: event.totalSeats,
          },
          data: updateData,
        });
        if (changed.count !== 1) {
          throw new Error('Event changed while you were editing it. Refresh and try again.');
        }

        const updated = await tx.event.findUnique({ where: { id } });
        if (!updated) throw new Error('Event not found after update');
        return toResponse(updated);
      } catch (error) {
        return normalizeUniqueError(error);
      }
    });
  }

  async delete(id: number) {
    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) throw new Error('Event not found');

    const bookingCount = await prisma.booking.count({ where: { eventId: id } });
    if (bookingCount > 0) {
      throw new Error('This event has booking history and cannot be deleted');
    }
    await prisma.event.delete({ where: { id } });
  }

  async addSeats(id: number, seats: number) {
    if (!Number.isSafeInteger(id) || id < 1) throw new Error('Invalid event ID');
    if (!Number.isSafeInteger(seats) || seats < 1) {
      throw new Error('seats must be a whole number of at least 1');
    }

    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) throw new Error('Event not found');

    const updated = await prisma.event.update({
      where: { id },
      data: {
        seatsAvailable: { increment: seats },
        totalSeats: { increment: seats },
      },
    });
    return toResponse(updated);
  }
}
