import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import api from '../api/client';
import { formatCurrency } from '../utils/formatCurrency';
import { Search, MapPin, CalendarDays, Ticket, SlidersHorizontal, Sparkles, X, ArrowUpRight, Armchair } from 'lucide-react';

interface EventItem {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  description?: string;
  date_time: string;
  ticket_price: number | string;
  seats_available: number;
  total_seats: number;
  is_past: boolean;
  is_sold_out: boolean;
}

const categories = [
  { value: '', label: 'All experiences' },
  { value: 'concert', label: 'Concerts' },
  { value: 'conference', label: 'Conferences' },
  { value: 'sports', label: 'Sports' },
  { value: 'theatre', label: 'Theatre' },
  { value: 'other', label: 'Other' },
];

export default function EventsPage() {
  const [filters, setFilters] = useState({
    name: '', category: '', venue: '', date_from: '', date_to: '', price_min: '', price_max: '',
  });
  const [bookingEvent, setBookingEvent] = useState<EventItem | null>(null);
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState('');
  const queryClient = useQueryClient();

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  const { data: events = [], isLoading, isError, refetch } = useQuery<EventItem[]>({
    queryKey: ['events', filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters.name.trim()) params.set('name', filters.name.trim());
      if (filters.category) params.set('category', filters.category);
      if (filters.venue.trim()) params.set('venue', filters.venue.trim());
      if (filters.date_from) params.set('date_from', new Date(filters.date_from).toISOString());
      if (filters.date_to) params.set('date_to', new Date(filters.date_to).toISOString());
      if (filters.price_min) params.set('price_min', filters.price_min);
      if (filters.price_max) params.set('price_max', filters.price_max);
      const { data } = await api.get(params.toString() ? `/events/search?${params.toString()}` : '/events');
      return data as EventItem[];
    },
  });

  const bookMutation = useMutation({
    mutationFn: async ({ eventId, quantity }: { eventId: number; quantity: number }) =>
      (await api.post(`/events/${eventId}/book`, { tickets: quantity })).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      setBookingEvent(null);
      setTickets(1);
      setError('');
    },
    onError: (err: any) => setError(err.response?.data?.detail || 'Booking failed. Please try again.'),
  });

  const totalAvailable = useMemo(() => events.reduce((sum, event) => sum + event.seats_available, 0), [events]);

  const setFilter = (key: keyof typeof filters, value: string) =>
    setFilters((current) => ({ ...current, [key]: value }));

  const clearFilters = () => setFilters({
    name: '', category: '', venue: '', date_from: '', date_to: '', price_min: '', price_max: '',
  });

  const openBooking = (event: EventItem) => {
    setBookingEvent(event);
    setTickets(1);
    setError('');
  };

  return (
    <div className="space-y-8">
      <section className="relative isolate overflow-hidden rounded-[30px] bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-900 px-6 py-9 text-white shadow-2xl shadow-indigo-950/10 sm:px-10 sm:py-12">
        <div className="absolute -right-20 -top-28 -z-10 h-80 w-80 rounded-full bg-fuchsia-500/20 blur-3xl" />
        <div className="absolute -bottom-32 right-1/3 -z-10 h-72 w-72 rounded-full bg-indigo-400/20 blur-3xl" />
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-indigo-200"><Sparkles size={13} /> Find your next moment</span>
          <h1 className="mt-5 text-4xl font-black leading-[1.08] tracking-tight sm:text-5xl">Make plans.<br /><span className="bg-gradient-to-r from-indigo-300 to-fuchsia-300 bg-clip-text text-transparent">Make memories.</span></h1>
          <p className="mt-4 max-w-lg text-sm leading-7 text-indigo-100/70 sm:text-base">From live music to big ideas, discover experiences worth showing up for. Find your event and reserve your seats in a few clicks.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3"><p className="text-2xl font-black">{events.length}</p><p className="text-[10px] font-bold uppercase tracking-wider text-indigo-200/70">Events found</p></div>
            <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3"><p className="text-2xl font-black">{totalAvailable.toLocaleString('en-IN')}</p><p className="text-[10px] font-bold uppercase tracking-wider text-indigo-200/70">Seats available</p></div>
          </div>
        </div>
        <div className="pointer-events-none absolute bottom-8 right-8 hidden h-44 w-44 rotate-12 items-center justify-center rounded-[34px] border border-white/15 bg-white/5 shadow-2xl backdrop-blur md:flex">
          <Ticket size={76} strokeWidth={1.1} className="text-indigo-200/80" />
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2"><span className="rounded-xl bg-indigo-50 p-2 text-indigo-600"><SlidersHorizontal size={17} /></span><div><h2 className="text-sm font-black text-slate-900">Find your event</h2><p className="text-xs text-slate-400">Search and refine your experience</p></div></div>
          {activeFilterCount > 0 && <button onClick={clearFilters} className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800"><X size={13} /> Clear {activeFilterCount} filters</button>}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="relative sm:col-span-2 lg:col-span-1"><span className="sr-only">Search events</span><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input value={filters.name} onChange={(e) => setFilter('name', e.target.value)} placeholder="Event name" className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50" /></label>
          <label><span className="sr-only">Venue</span><input value={filters.venue} onChange={(e) => setFilter('venue', e.target.value)} placeholder="Venue or city" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50" /></label>
          <label><span className="sr-only">Category</span><select value={filters.category} onChange={(e) => setFilter('category', e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm outline-none focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50">{categories.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
          <label><span className="sr-only">Minimum ticket price</span><input type="number" min="0" step="0.01" value={filters.price_min} onChange={(e) => setFilter('price_min', e.target.value)} placeholder="Min price ₹" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm outline-none focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50" /></label>
          <label><span className="sr-only">Maximum ticket price</span><input type="number" min="0" step="0.01" value={filters.price_max} onChange={(e) => setFilter('price_max', e.target.value)} placeholder="Max price ₹" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm outline-none focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50" /></label>
          <label><span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-400">From date</span><input type="datetime-local" value={filters.date_from} onChange={(e) => setFilter('date_from', e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs outline-none focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50" /></label>
          <label><span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-400">To date</span><input type="datetime-local" value={filters.date_to} onChange={(e) => setFilter('date_to', e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs outline-none focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50" /></label>
        </div>
      </section>

      <section>
        <div className="mb-5 flex items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">Curated for you</p><h2 className="mt-1 text-2xl font-black tracking-tight text-slate-900">Upcoming experiences</h2></div><span className="text-xs font-semibold text-slate-400">{events.length} result(s)</span></div>
        {isLoading ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map((item) => <div key={item} className="h-64 animate-pulse rounded-3xl bg-slate-200" />)}</div> :
          isError ? <div className="rounded-3xl border border-rose-100 bg-white py-16 text-center"><p className="font-bold text-slate-800">Unable to load events</p><p className="mt-1 text-sm text-slate-500">Check that the backend is running and try again.</p><button onClick={() => refetch()} className="mt-4 rounded-xl bg-slate-950 px-4 py-2 text-sm font-bold text-white">Retry</button></div> :
          events.length === 0 ? <div className="rounded-3xl border border-dashed border-slate-300 bg-white py-16 text-center"><Ticket size={32} className="mx-auto text-slate-300" /><p className="mt-3 font-bold text-slate-800">No events match your filters</p><p className="mt-1 text-sm text-slate-500">Try changing your search criteria.</p><button onClick={clearFilters} className="mt-4 text-sm font-bold text-indigo-600">Clear filters</button></div> :
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {events.map((event, index) => {
              const accents = ['from-violet-600 to-indigo-800', 'from-cyan-600 to-blue-800', 'from-fuchsia-600 to-purple-900', 'from-amber-500 to-rose-700', 'from-emerald-600 to-teal-800', 'from-blue-600 to-slate-900'];
              const booked = event.total_seats - event.seats_available;
              const progress = event.total_seats ? Math.min(100, booked / event.total_seats * 100) : 0;
              return (
                <article key={event.id} className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-indigo-100 hover:shadow-xl hover:shadow-indigo-950/5">
                  <div className={`relative flex h-36 items-end overflow-hidden bg-gradient-to-br ${accents[index % accents.length]} p-5 text-white`}>
                    <div className="absolute -right-5 -top-12 h-40 w-40 rounded-full border border-white/15" /><div className="absolute -right-1 -top-5 h-28 w-28 rounded-full border border-white/15" />
                    <span className="relative rounded-full border border-white/20 bg-white/15 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] backdrop-blur">{event.category}</span>
                    <span className="absolute right-5 top-5 font-mono text-[10px] font-bold tracking-wider text-white/70">{event.event_code}</span>
                    <Ticket className="absolute bottom-4 right-5 h-12 w-12 rotate-12 text-white/20" />
                  </div>
                  <div className="p-5">
                    <h3 className="line-clamp-1 text-lg font-black text-slate-900">{event.name}</h3>
                    <p className="mt-1 line-clamp-2 min-h-[40px] text-xs leading-5 text-slate-500">{event.description || 'Join this experience and make memories worth keeping.'}</p>
                    <div className="mt-4 space-y-2.5 text-xs font-medium text-slate-500">
                      <div className="flex items-center gap-2"><MapPin size={14} className="shrink-0 text-indigo-500" />{event.venue}</div>
                      <div className="flex items-center gap-2"><CalendarDays size={14} className="shrink-0 text-indigo-500" />{format(new Date(event.date_time), 'PPp')}</div>
                      <div className="flex items-center gap-2"><Armchair size={14} className="shrink-0 text-indigo-500" />{event.seats_available.toLocaleString('en-IN')} seats available</div>
                    </div>
                    <div className="mt-4"><div className="mb-1.5 flex justify-between text-[10px] font-semibold text-slate-400"><span>Seat availability</span><span>{Math.round(100 - progress)}% left</span></div><div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500" style={{ width: `${progress}%` }} /></div></div>
                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                      <div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Tickets from</p><p className="text-xl font-black text-slate-950">{formatCurrency(Number(event.ticket_price))}</p></div>
                      <button disabled={event.is_sold_out || event.is_past} onClick={() => openBooking(event)} className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400">{event.is_sold_out ? 'Sold out' : event.is_past ? 'Event started' : 'Book tickets'}{!event.is_sold_out && !event.is_past && <ArrowUpRight size={14} />}</button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>}
      </section>

      {bookingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="booking-title">
          <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="bg-gradient-to-br from-slate-950 to-indigo-900 p-6 text-white"><div className="flex items-start justify-between"><div><p className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-300">Secure reservation</p><h2 id="booking-title" className="mt-2 text-2xl font-black">Book your tickets</h2><p className="mt-1 text-sm text-indigo-100/70">{bookingEvent.name}</p></div><button onClick={() => setBookingEvent(null)} className="rounded-xl bg-white/10 p-2 text-white hover:bg-white/20" aria-label="Close booking"><X size={18} /></button></div></div>
            <div className="p-6">
              {error && <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">{error}</div>}
              <div className="flex items-center justify-between rounded-2xl bg-slate-50 p-4"><div><p className="text-xs font-bold text-slate-800">Ticket quantity</p><p className="mt-1 text-[11px] text-slate-400">Up to {bookingEvent.seats_available} available</p></div><div className="flex items-center gap-3"><button onClick={() => setTickets((value) => Math.max(1, value - 1))} disabled={tickets <= 1} className="h-9 w-9 rounded-xl border border-slate-200 bg-white text-lg font-bold text-slate-700 disabled:opacity-30">−</button><span className="w-5 text-center text-lg font-black">{tickets}</span><button onClick={() => setTickets((value) => Math.min(bookingEvent.seats_available, value + 1))} disabled={tickets >= bookingEvent.seats_available} className="h-9 w-9 rounded-xl border border-slate-200 bg-white text-lg font-bold text-slate-700 disabled:opacity-30">+</button></div></div>
              <div className="mt-5 flex items-center justify-between"><span className="text-sm font-semibold text-slate-500">Total amount</span><span className="text-2xl font-black text-slate-950">{formatCurrency(Number(bookingEvent.ticket_price) * tickets)}</span></div>
              <div className="mt-6 flex gap-3"><button onClick={() => setBookingEvent(null)} className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50">Not now</button><button onClick={() => bookMutation.mutate({ eventId: bookingEvent.id, quantity: tickets })} disabled={bookMutation.isPending || tickets < 1 || tickets > bookingEvent.seats_available} className="flex-1 rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 disabled:opacity-50">{bookMutation.isPending ? 'Reserving…' : 'Confirm booking'}</button></div>
              <p className="mt-4 text-center text-[10px] text-slate-400">Your booking will be saved to your account immediately.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
