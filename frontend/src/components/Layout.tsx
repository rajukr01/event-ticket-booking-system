import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { CalendarDays, Ticket, LogOut, ShieldCheck, Sparkles } from 'lucide-react';

export default function Layout() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navClass = (path: string) =>
    `inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition ${
      location.pathname === path
        ? 'bg-indigo-50 text-indigo-700'
        : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-lg shadow-indigo-900/15">
              <Ticket className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-lg font-black tracking-tight text-slate-950">evently<span className="text-indigo-600">.</span></span>
              <span className="block -mt-1 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Discover more</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <Link to="/" className={navClass('/')}><CalendarDays size={16} /> Explore events</Link>
            <Link to="/bookings" className={navClass('/bookings')}><Ticket size={16} /> My bookings</Link>
            {isAdmin && <Link to="/admin" className={navClass('/admin')}><ShieldCheck size={16} /> Admin studio</Link>}
          </nav>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-bold text-slate-800">{user?.full_name}</p>
              <p className="text-[11px] font-medium text-slate-400">{isAdmin ? 'Administrator' : 'Event member'}</p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-black text-white">
              {(user?.full_name || user?.email || 'U').slice(0, 1).toUpperCase()}
            </span>
            <button onClick={handleLogout} title="Sign out" className="rounded-xl border border-slate-200 p-2.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600">
              <LogOut size={17} />
            </button>
          </div>
        </div>
        <div className="flex gap-1 overflow-x-auto border-t border-slate-100 px-4 py-2 md:hidden">
          <Link to="/" className={navClass('/')}><CalendarDays size={15} /> Events</Link>
          <Link to="/bookings" className={navClass('/bookings')}><Ticket size={15} /> Bookings</Link>
          {isAdmin && <Link to="/admin" className={navClass('/admin')}><ShieldCheck size={15} /> Admin</Link>}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-7 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">
          <Sparkles size={14} /> Your next experience starts here
        </div>
        <Outlet />
      </main>
      <footer className="mt-16 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>© {new Date().getFullYear()} Evently. Event booking made simple.</span>
          <span>Secure reservations · Instant booking records</span>
        </div>
      </footer>
    </div>
  );
}
