import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Ticket, ArrowRight, Sparkles } from 'lucide-react';

export default function RegisterPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(email, password, fullName);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to create your account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-700 via-violet-800 to-slate-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-cyan-400/20 blur-3xl" />
        <Link to="/" className="relative flex items-center gap-3"><span className="rounded-2xl bg-white/10 p-3"><Ticket size={22} /></span><span className="text-xl font-black tracking-tight">evently<span className="text-indigo-300">.</span></span></Link>
        <div className="relative max-w-lg"><span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-indigo-100"><Sparkles size={13} /> Join the experience</span><h1 className="mt-6 text-5xl font-black leading-[1.08] tracking-tight">Good things<br />happen when<br /><span className="text-cyan-200">you show up.</span></h1><p className="mt-5 max-w-md text-base leading-7 text-indigo-100/75">Create your account to book events, manage your reservations, and make every outing count.</p></div>
        <p className="relative text-xs text-indigo-100/50">One account. Every experience.</p>
      </section>
      <section className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-10 inline-flex items-center gap-2 text-sm font-black text-slate-900 lg:hidden"><Ticket className="text-indigo-600" /> evently.</Link>
          <p className="text-xs font-black uppercase tracking-[0.2em] text-indigo-600">Get started</p>
          <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950">Create your account</h2>
          <p className="mt-2 text-sm text-slate-500">Join Evently and find your next favourite experience.</p>
          {error && <div role="alert" className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <label className="block"><span className="mb-2 block text-xs font-bold text-slate-700">Full name</span><input type="text" required minLength={2} autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your full name" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50" /></label>
            <label className="block"><span className="mb-2 block text-xs font-bold text-slate-700">Email address</span><input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50" /></label>
            <label className="block"><span className="mb-2 block text-xs font-bold text-slate-700">Password</span><input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50" /><span className="mt-1.5 block text-[11px] text-slate-400">Use at least 8 characters.</span></label>
            <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 py-3.5 text-sm font-bold text-white shadow-lg shadow-slate-900/10 transition hover:bg-indigo-700 disabled:opacity-50">{loading ? 'Creating account…' : 'Create account'}{!loading && <ArrowRight size={16} />}</button>
          </form>
          <p className="mt-7 text-center text-sm text-slate-500">Already registered? <Link to="/login" className="font-bold text-indigo-600 hover:text-indigo-800">Sign in</Link></p>
        </div>
      </section>
    </main>
  );
}
