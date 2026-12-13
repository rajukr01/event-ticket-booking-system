import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import api from '../api/client';
import { formatCurrency } from '../utils/formatCurrency';
import { CalendarDays, MapPin, Ticket, XCircle, CheckCircle2, Clock3 } from 'lucide-react';

interface Booking {
  id: number;
  tickets: number;
  total_price: string;
  status: string;
  booked_at: string;
  cancelled_at?: string;
  event?: {
    id: number;
    name: string;
    venue: string;
    date_time: string;
    is_past: boolean;
  };
}

export default function MyBookingsPage() {
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const { data: bookings = [], isLoading, isError, refetch } = useQuery<Booking[]>({
    queryKey: ['bookings'],
    queryFn: async () => (await api.get('/bookings/me')).data,
  });

  const cancelMutation = useMutation({
    mutationFn: async (bookingId: number) => (await api.post(`/bookings/${bookingId}/cancel`)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      setFeedback('Booking cancelled. The tickets have been returned to event inventory.');
      setError('');
    },
    onError: (err: any) => {
      setError(err.response?.data?.detail || 'Unable to cancel this booking.');
      setFeedback('');
    },
  });

  const confirmedCount = bookings.filter((booking) => booking.status === 'confirmed').length;
  const cancelledCount = bookings.filter((booking) => booking.status === 'cancelled').length;

  return (
    <div className="space-y-7">
      <section className="rounded-[28px] bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-900 p-7 text-white shadow-xl shadow-indigo-950/10 sm:p-9">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-indigo-300">Your account</p>
        <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">My bookings</h1>
        <p className="mt-2 text-sm text-indigo-100/70">All your reservations, tickets and cancellation details in one place.</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <div className="rounded-2xl border border-white/10 bg-white/10 px-5 py-3"><p className="text-2xl font-black">{bookings.length}</p><p className="text-[10px] font-bold uppercase tracking-wider text-indigo-200/70">Total</p></div>
          <div className="rounded-2xl border border-white/10 bg-white/10 px-5 py-3"><p className="text-2xl font-black">{confirmedCount}</p><p className="text-[10px] font-bold uppercase tracking-wider text-indigo-200/70">Confirmed</p></div>
          <div className="rounded-2xl border border-white/10 bg-white/10 px-5 py-3"><p className="text-2xl font-black">{cancelledCount}</p><p className="text-[10px] font-bold uppercase tracking-wider text-indigo-200/70">Cancelled</p></div>
        </div>
      </section>

      {(error || feedback) && <div role="alert" className={`rounded-2xl px-4 py-3 text-sm font-medium ${error ? 'border border-rose-200 bg-rose-50 text-rose-700' : 'border border-emerald-200 bg-emerald-50 text-emerald-700'}`}>{error || feedback}</div>}

      <div className="flex items-center justify-between"><div><h2 className="text-xl font-black text-slate-900">Reservation history</h2><p className="mt-1 text-sm text-slate-500">Your most recent bookings appear first.</p></div><button onClick={() => refetch()} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Refresh</button></div>

      {isLoading ? <div className="rounded-3xl border border-slate-200 bg-white py-20 text-center text-sm text-slate-400">Loading your bookings…</div> :
        isError ? <div className="rounded-3xl border border-rose-100 bg-white py-16 text-center"><XCircle className="mx-auto text-rose-400" size={30} /><p className="mt-3 font-bold text-slate-800">Could not load bookings</p><p className="mt-1 text-sm text-slate-500">Check your connection and try again.</p><button onClick={() => refetch()} className="mt-4 rounded-xl bg-slate-950 px-4 py-2 text-sm font-bold text-white">Try again</button></div> :
        bookings.length === 0 ? <div className="rounded-3xl border border-dashed border-slate-300 bg-white py-20 text-center"><Ticket className="mx-auto text-slate-300" size={34} /><p className="mt-3 font-bold text-slate-800">No bookings yet</p><p className="mt-1 text-sm text-slate-500">Explore events and reserve your first ticket.</p></div> :
        <div className="space-y-4">
          {bookings.map((booking) => {
            const confirmed = booking.status === 'confirmed';
            const cancellable = confirmed && booking.event && !booking.event.is_past;
            return (
              <article key={booking.id} className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-col justify-between gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider ${confirmed ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{confirmed ? <CheckCircle2 size={12} /> : <XCircle size={12} />}{booking.status}</span>
                      <span className="font-mono text-[10px] font-bold text-slate-400">BOOKING #{booking.id}</span>
                    </div>
                    <h3 className="mt-3 text-lg font-black text-slate-900">{booking.event?.name || 'Event unavailable'}</h3>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs font-medium text-slate-500">
                      <span className="inline-flex items-center gap-1.5"><MapPin size={13} />{booking.event?.venue || 'Venue unavailable'}</span>
                      <span className="inline-flex items-center gap-1.5"><CalendarDays size={13} />{booking.event?.date_time ? format(new Date(booking.event.date_time), 'PPp') : 'Date unavailable'}</span>
                      <span className="inline-flex items-center gap-1.5"><Clock3 size={13} />Booked {format(new Date(booking.booked_at), 'PP')}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-5 border-t border-slate-100 pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
                    <div><p className="text-xs font-semibold text-slate-400">{booking.tickets} ticket(s)</p><p className="mt-1 text-xl font-black text-slate-900">{formatCurrency(Number(booking.total_price))}</p></div>
                    {cancellable && <button onClick={() => { if (window.confirm('Cancel this booking? The tickets will be returned to the available seat count.')) cancelMutation.mutate(booking.id); }} disabled={cancelMutation.isPending} className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-2.5 text-xs font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"><XCircle size={14} />Cancel</button>}
                  </div>
                </div>
                {!confirmed && booking.cancelled_at && <div className="border-t border-slate-100 bg-slate-50 px-5 py-2.5 text-xs text-slate-500">Cancelled on {format(new Date(booking.cancelled_at), 'PPp')}</div>}
              </article>
            );
          })}
        </div>}
    </div>
  );
}
