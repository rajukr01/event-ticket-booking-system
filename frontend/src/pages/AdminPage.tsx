import { FormEvent, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../api/client';
import { formatCurrency } from '../utils/formatCurrency';
import { CalendarDays, Edit3, Plus, Trash2, Users, X, Armchair } from 'lucide-react';

type EventItem = {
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
};

type EventForm = {
  event_code: string;
  name: string;
  venue: string;
  category: string;
  description: string;
  date_time: string;
  ticket_price: string;
  seats_available: string;
  total_seats: string;
};

const emptyForm: EventForm = {
  event_code: '', name: '', venue: '', category: 'concert', description: '',
  date_time: '', ticket_price: '', seats_available: '', total_seats: '',
};

function toLocalDateTime(value: string) {
  const date = new Date(value);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 16);
}

export default function AdminPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<EventForm>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [seatEvent, setSeatEvent] = useState<EventItem | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState('10');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const { data: events = [], isLoading, isError, refetch } = useQuery<EventItem[]>({
    queryKey: ['events'],
    queryFn: async () => (await api.get('/events')).data,
  });

  const stats = useMemo(() => ({
    events: events.length,
    available: events.reduce((sum, event) => sum + event.seats_available, 0),
    sold: events.reduce((sum, event) => sum + event.total_seats - event.seats_available, 0),
  }), [events]);

  const saveMutation = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      if (editingId) return (await api.put(`/events/${editingId}`, payload)).data;
      return (await api.post('/events', payload)).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      setSuccess(editingId ? 'Event updated successfully.' : 'Event created successfully.');
      setError('');
      setEditingId(null);
      setForm(emptyForm);
    },
    onError: (err: any) => {
      setError(err.response?.data?.detail || 'Unable to save the event.');
      setSuccess('');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => api.delete(`/events/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      setSuccess('Event deleted successfully.');
      setError('');
    },
    onError: (err: any) => {
      setError(err.response?.data?.detail || 'Unable to delete event. Events with booking history are retained.');
      setSuccess('');
    },
  });

  const seatsMutation = useMutation({
    mutationFn: async ({ id, seats }: { id: number; seats: number }) =>
      (await api.post(`/events/${id}/add-seats`, { seats })).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      setSeatEvent(null);
      setSeatsToAdd('10');
      setSuccess('Additional seats added successfully.');
      setError('');
    },
    onError: (err: any) => {
      setError(err.response?.data?.detail || 'Unable to add seats.');
      setSuccess('');
    },
  });

  const startEdit = (event: EventItem) => {
    setEditingId(event.id);
    setForm({
      event_code: event.event_code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      description: event.description || '',
      date_time: toLocalDateTime(event.date_time),
      ticket_price: String(event.ticket_price),
      seats_available: String(event.seats_available),
      total_seats: String(event.total_seats),
    });
    setError('');
    setSuccess('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    const parsedDate = new Date(form.date_time);
    if (Number.isNaN(parsedDate.getTime())) {
      setError('Please enter a valid event date and time.');
      return;
    }
    saveMutation.mutate({
      event_code: form.event_code.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      description: form.description.trim(),
      date_time: parsedDate.toISOString(),
      ticket_price: Number(form.ticket_price),
      seats_available: Number(form.seats_available),
      total_seats: Number(form.total_seats),
    });
  };

  const updateField = (key: keyof EventForm, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-[28px] bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-900 p-7 text-white shadow-xl shadow-indigo-950/10 sm:p-9">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-indigo-300">Control centre</p>
            <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Admin studio</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-indigo-100/70">Create and maintain events, manage ticket inventory, and monitor booking capacity.</p>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {[
              { label: 'Events', value: stats.events, icon: CalendarDays },
              { label: 'Available', value: stats.available, icon: Armchair },
              { label: 'Booked', value: stats.sold, icon: Users },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="min-w-[82px] rounded-2xl border border-white/10 bg-white/10 p-3 backdrop-blur">
                <Icon size={16} className="text-indigo-200" />
                <p className="mt-2 text-xl font-black">{value}</p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-200/70">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {(error || success) && (
        <div role="alert" className={`rounded-2xl px-4 py-3 text-sm font-medium ${error ? 'border border-rose-200 bg-rose-50 text-rose-700' : 'border border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
          {error || success}
        </div>
      )}

      <div className="grid gap-7 xl:grid-cols-[minmax(320px,0.85fr)_minmax(0,1.4fr)]">
        <section className="h-fit rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">{editingId ? 'Edit event' : 'Event setup'}</p>
              <h2 className="mt-1 text-xl font-black text-slate-900">{editingId ? 'Update event' : 'Create an event'}</h2>
            </div>
            {editingId ? (
              <button type="button" onClick={() => { setEditingId(null); setForm(emptyForm); }} className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Cancel edit"><X size={18} /></button>
            ) : <span className="rounded-xl bg-indigo-50 p-3 text-indigo-600"><Plus size={19} /></span>}
          </div>

          <form onSubmit={submit} className="space-y-4">
            {([
              ['event_code', 'Event code', 'e.g. MUSIC-2027'],
              ['name', 'Event name', 'Summer music festival'],
              ['venue', 'Venue', 'Venue / location'],
            ] as const).map(([key, label, placeholder]) => (
              <label key={key} className="block">
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">{label}</span>
                <input required value={form[key]} onChange={(e) => updateField(key, e.target.value)} placeholder={placeholder}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50" />
              </label>
            ))}

            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">Category</span>
              <select value={form.category} onChange={(e) => updateField('category', e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm outline-none focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50">
                <option value="concert">Concert</option><option value="conference">Conference</option>
                <option value="sports">Sports</option><option value="theatre">Theatre</option><option value="other">Other</option>
              </select>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">Description</span>
              <textarea rows={3} value={form.description} onChange={(e) => updateField('description', e.target.value)}
                placeholder="Tell guests what makes this event special"
                className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm outline-none focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50" />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">Date and time</span>
              <input type="datetime-local" required value={form.date_time} onChange={(e) => updateField('date_time', e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm outline-none focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50" />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">Ticket price (₹)</span>
                <input required type="number" min="0.01" step="0.01" value={form.ticket_price} onChange={(e) => updateField('ticket_price', e.target.value)} placeholder="999"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">Available seats</span>
                <input required type="number" min="0" step="1" value={form.seats_available} onChange={(e) => updateField('seats_available', e.target.value)} placeholder="100"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50" />
              </label>
            </div>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">Total capacity</span>
              <input required type="number" min="1" step="1" value={form.total_seats} onChange={(e) => updateField('total_seats', e.target.value)} placeholder="100"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm outline-none focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50" />
            </label>

            <button type="submit" disabled={saveMutation.isPending}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-slate-900/10 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">
              <Plus size={17} /> {saveMutation.isPending ? 'Saving…' : editingId ? 'Save event changes' : 'Create event'}
            </button>
          </form>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">Inventory</p>
              <h2 className="mt-1 text-xl font-black text-slate-900">Manage events</h2>
            </div>
            <button onClick={() => refetch()} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Refresh</button>
          </div>

          {isLoading ? <p className="py-12 text-center text-sm text-slate-400">Loading events…</p> :
            isError ? <p className="py-12 text-center text-sm text-rose-600">Unable to load events. Please refresh.</p> :
            events.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-200 py-14 text-center"><CalendarDays className="mx-auto text-slate-300" size={28} /><p className="mt-3 text-sm font-semibold text-slate-500">No events created yet</p><p className="mt-1 text-xs text-slate-400">Create your first event using the form.</p></div> :
            <div className="space-y-3">
              {events.map((event) => {
                const booked = event.total_seats - event.seats_available;
                const progress = event.total_seats > 0 ? Math.min(100, (booked / event.total_seats) * 100) : 0;
                return (
                  <article key={event.id} className="rounded-2xl border border-slate-100 p-4 transition hover:border-indigo-100 hover:bg-slate-50/60">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg bg-indigo-50 px-2 py-1 text-[10px] font-black uppercase tracking-wider text-indigo-700">{event.category}</span>
                          <span className="font-mono text-[10px] font-bold text-slate-400">{event.event_code}</span>
                        </div>
                        <h3 className="mt-2 truncate text-base font-extrabold text-slate-900">{event.name}</h3>
                        <p className="mt-1 text-xs text-slate-500">{event.venue} · {new Date(event.date_time).toLocaleString()}</p>
                      </div>
                      <p className="shrink-0 text-base font-black text-slate-900">{formatCurrency(Number(event.ticket_price))}</p>
                    </div>
                    <div className="mt-4">
                      <div className="mb-1.5 flex justify-between text-[11px] font-semibold text-slate-500">
                        <span>{booked} booked</span><span>{event.seats_available} available / {event.total_seats}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500" style={{ width: `${progress}%` }} /></div>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button onClick={() => startEdit(event)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"><Edit3 size={13} /> Edit</button>
                      <button onClick={() => { setSeatEvent(event); setError(''); }} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"><Users size={13} /> Add seats</button>
                      <button onClick={() => { if (window.confirm('Delete this event? Events with booking history cannot be deleted.')) deleteMutation.mutate(event.id); }} disabled={deleteMutation.isPending}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-100 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-50"><Trash2 size={13} /> Delete</button>
                    </div>
                  </article>
                );
              })}
            </div>}
        </section>
      </div>

      {seatEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="add-seats-title">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div><p className="text-xs font-bold uppercase tracking-wider text-emerald-600">Inventory adjustment</p><h2 id="add-seats-title" className="mt-1 text-xl font-black">Add seats</h2><p className="mt-1 text-sm text-slate-500">{seatEvent.name}</p></div>
              <button onClick={() => setSeatEvent(null)} className="rounded-xl p-2 text-slate-400 hover:bg-slate-100" aria-label="Close"><X size={18} /></button>
            </div>
            <label className="mt-6 block"><span className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">Number of additional seats</span><input autoFocus type="number" min="1" step="1" value={seatsToAdd} onChange={(e) => setSeatsToAdd(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-50" /></label>
            <div className="mt-6 flex gap-3"><button onClick={() => setSeatEvent(null)} className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-600">Cancel</button><button disabled={seatsMutation.isPending || !Number.isSafeInteger(Number(seatsToAdd)) || Number(seatsToAdd) < 1} onClick={() => seatsMutation.mutate({ id: seatEvent.id, seats: Number(seatsToAdd) })} className="flex-1 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50">{seatsMutation.isPending ? 'Adding…' : 'Add seats'}</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
