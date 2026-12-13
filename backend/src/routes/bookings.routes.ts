import { Router, Response } from 'express';
import { BookingService } from '../services/booking.service';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();
const bookingService = new BookingService();

router.use(authenticate);

// My bookings
router.get('/me', async (req: AuthRequest, res: Response) => {
  try {
    const bookings = await bookingService.listForUser(req.user!.id);
    res.json(bookings);
  } catch (err: any) {
    res.status(500).json({ detail: err.message });
  }
});

// Cancel booking
router.post('/:id/cancel', async (req: AuthRequest, res: Response) => {
  try {
    const booking = await bookingService.cancel(req.user!.id, Number(req.params.id));
    res.json({
      message: 'Booking cancelled successfully. Seats have been restored.',
      booking,
    });
  } catch (err: any) {
    const message = String(err.message || 'Cancellation failed');
    const status = message === 'Booking not found' ? 404
      : message.includes('own bookings') ? 403
      : 400;
    res.status(status).json({ detail: message });
  }
});

export default router;
