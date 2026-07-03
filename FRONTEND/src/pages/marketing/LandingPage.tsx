import { useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { Icon, type IconName } from '@/components/ui';
import { AuthModal, type AuthMode } from './AuthModal';

function isAuthMode(value: unknown): value is AuthMode {
  return value === 'login' || value === 'register';
}

const NAV_LINKS = ['Library', 'Labs', 'Equipment', 'Bus Fleet', 'Academics'];

const FEATURES: { icon: IconName; title: string; description: string }[] = [
  {
    icon: 'book',
    title: 'Library',
    description: 'Browse the catalogue, borrow and return books, and track due dates in real time.',
  },
  {
    icon: 'beaker',
    title: 'Labs & Rooms',
    description: 'Book labs and rooms with live conflict detection — no more double-booked slots.',
  },
  {
    icon: 'cpu',
    title: 'Equipment',
    description: 'Request, check out, and return shared equipment with full condition tracking.',
  },
  {
    icon: 'bus',
    title: 'Bus Fleet',
    description: 'Reserve a seat on scheduled trips and get notified of delays or cancellations.',
  },
  {
    icon: 'clipboard',
    title: 'Academic Logbook',
    description: 'Attendance, assignments, and internal marks — all in one place for faculty and students.',
  },
  {
    icon: 'shield',
    title: 'Admin Oversight',
    description: 'Role-based approvals, audit trails, and live dashboards keep everything accountable.',
  },
];

/** Public marketing homepage shown to signed-out visitors at "/". */
export function LandingPage() {
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const requestedAuth = (location.state as { openAuth?: AuthMode } | null)?.openAuth ?? searchParams.get('auth');
  const [authMode, setAuthMode] = useState<AuthMode | null>(isAuthMode(requestedAuth) ? requestedAuth : null);

  return (
    <div className="min-h-screen bg-white">
      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <div className="relative isolate overflow-hidden">
        {/* Campus photo (FRONTEND/public/hero-campus.jpg) */}
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/hero-campus.jpg')" }}
        />
        {/* Brand-colored overlay for text legibility over the photo */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary-900/85 via-primary-800/65 to-indigo-900/70" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

        {/* Navbar */}
        <nav className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15 ring-1 ring-white/25">
              <Icon name="shield" className="h-5 w-5 text-white" />
            </div>
            <span className="text-lg font-bold text-white">CampusRM</span>
          </div>

          <div className="hidden items-center gap-8 lg:flex">
            {NAV_LINKS.map((link) => (
              <span key={link} className="text-sm font-medium text-primary-100/90">
                {link}
              </span>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setAuthMode('login')}
              className="rounded-md px-3.5 py-2 text-sm font-medium text-white hover:bg-white/10"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('register')}
              className="rounded-md bg-white px-3.5 py-2 text-sm font-semibold text-primary-700 shadow-sm hover:bg-primary-50"
            >
              Get Started
            </button>
          </div>
        </nav>

        {/* Hero content */}
        <div className="relative z-10 mx-auto flex max-w-4xl flex-col items-center px-6 py-28 text-center lg:py-36">
          <span className="rounded-full bg-white/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-primary-100 ring-1 ring-white/20">
            Smart Campus Platform
          </span>
          <h1 className="mt-6 text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl">
            Every Campus Resource, <span className="text-primary-200">One Platform</span>
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-primary-100 sm:text-lg">
            Book labs, check out equipment, reserve a bus seat, and manage the library — with real-time
            availability, role-based approvals, and a full audit trail behind every action.
          </p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setAuthMode('register')}
              className="rounded-md bg-white px-6 py-3 text-sm font-semibold text-primary-700 shadow-md hover:bg-primary-50"
            >
              Create an account
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('login')}
              className="rounded-md px-6 py-3 text-sm font-semibold text-white ring-1 ring-white/30 hover:bg-white/10"
            >
              Sign in to your account
            </button>
          </div>
        </div>
      </div>

      {/* ── Feature grid ──────────────────────────────────────────────────── */}
      <div className="mx-auto max-w-7xl px-6 py-20 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold text-gray-900">Everything your campus needs</h2>
          <p className="mt-3 text-gray-500">
            One login, six modules, and a single source of truth for who has what — and when it's due back.
          </p>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-xl bg-gray-50 p-6 ring-1 ring-gray-100">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-50">
                <Icon name={f.icon} className="h-6 w-6 text-primary-600" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-gray-900">{f.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-gray-500">{f.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Footer ────────────────────────────────────────────────────────── */}
      <footer className="border-t border-gray-100 px-6 py-8 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 sm:flex-row">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary-600">
              <Icon name="shield" className="h-4 w-4 text-white" />
            </div>
            <span className="text-sm font-semibold text-gray-700">CampusRM</span>
          </div>
          <p className="text-xs text-gray-400">
            © {new Date().getFullYear()} CampusRM — Campus Resource Management System
          </p>
        </div>
      </footer>

      <AuthModal mode={authMode} onClose={() => setAuthMode(null)} onSwitchMode={setAuthMode} />
    </div>
  );
}
