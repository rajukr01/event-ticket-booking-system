import { Router, Response } from 'express';
import { EventService } from '../services/event.service';
import { BookingService } from '../services/booking.service';
import { authenticate, requireAdmin, AuthRequest } from '../middleware/auth';

const router = Router();
const eventService = new EventService();
const bookingService = new BookingService();

// All event routes require authentication
router.use(authenticate);

// Create event (Admin only)
router.post('/', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const body = req.body;
    const event = await eventService.create({
      eventCode: body.event_code || body.eventCode,
      name: body.name,
      venue: body.venue,
      category: body.category,
      description: body.description,
      dateTime: body.date_time || body.dateTime,
      ticketPrice: Number(body.ticket_price ?? body.ticketPrice),
      seatsAvailable: Number(body.seats_available ?? body.seatsAvailable),
      totalSeats: Number(body.total_seats ?? body.totalSeats ?? body.seats_available ?? body.seatsAvailable),
    });
    res.status(201).json(event);
  } catch (err: any) {
    res.status(err.message?.includes('already exists') ? 409 : 400).json({ detail: err.message });
  }
});

// List upcoming events
router.get('/', async (_req: AuthRequest, res: Response) => {
  try {
    const events = await eventService.listUpcoming();
    res.json(events);
  } catch (err: any) {
    res.status(500).json({ detail: err.message });
  }
});

// Search events
router.get('/search', async (req: AuthRequest, res: Response) => {
  try {
    const events = await eventService.search({
      name: req.query.name as string | undefined,
      venue: req.query.venue as string | undefined,
      category: req.query.category as string | undefined,
      dateFrom: req.query.date_from as string | undefined,
      dateTo: req.query.date_to as string | undefined,
      priceMin: req.query.price_min ? Number(req.query.price_min) : undefined,
      priceMax: req.query.price_max ? Number(req.query.price_max) : undefined,
    });
    res.json(events);
  } catch (err: any) {
    res.status(400).json({ detail: err.message });
  }
});

// Get single event
router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const event = await eventService.getById(Number(req.params.id));
    res.json(event);
  } catch (err: any) {
    res.status(404).json({ detail: err.message });
  }
});

// Update event (Admin only)
router.put('/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const body = req.body;
    const event = await eventService.update(Number(req.params.id), {
      eventCode: body.event_code ?? body.eventCode,
      name: body.name,
      venue: body.venue,
      category: body.category,
      description: body.description,
      dateTime: body.date_time ?? body.dateTime,
      ticketPrice: body.ticket_price !== undefined ? Number(body.ticket_price) : body.ticketPrice,
      seatsAvailable: body.seats_available !== undefined ? Number(body.seats_available) : body.seatsAvailable,
      totalSeats: body.total_seats !== undefined ? Number(body.total_seats) : body.totalSeats,
    });
    res.json(event);
  } catch (err: any) {
    res.status(400).json({ detail: err.message });
  }
});

// Delete event (Admin only)
router.delete('/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    await eventService.delete(Number(req.params.id));
    res.status(204).send();
  } catch (err: any) {
    const status = err.message === 'Event not found' ? 404 : 409;
    res.status(status).json({ detail: err.message });
  }
});

// Add seats (Admin only)
router.post('/:id/add-seats', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const seats = Number(req.body.seats);
    if (!Number.isSafeInteger(seats) || seats < 1) {
      res.status(400).json({ detail: 'seats must be a whole number of at least 1' });
      return;
    }
    const event = await eventService.addSeats(Number(req.params.id), seats);
    res.json(event);
  } catch (err: any) {
    res.status(400).json({ detail: err.message });
  }
});

// Book tickets
router.post('/:id/book', async (req: AuthRequest, res: Response) => {
  try {
    const tickets = Number(req.body.tickets);
    if (!Number.isSafeInteger(tickets) || tickets < 1) {
      res.status(400).json({ detail: 'tickets must be a whole number of at least 1' });
      return;
    }
    const booking = await bookingService.book(req.user!.id, Number(req.params.id), tickets);
    res.status(201).json(booking);
  } catch (err: any) {
    res.status(400).json({ detail: err.message });
  }
});

export default router;
