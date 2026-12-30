import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, BookOpen, Mic, PenLine, TrendingUp } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const tabs = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Home' },
  { to: '/vocabulary', icon: BookOpen, label: 'Words' },
  { to: '/speaking', icon: Mic, label: 'Speak' },
  { to: '/grammar', icon: PenLine, label: 'Grammar' },
  { to: '/progress', icon: TrendingUp, label: 'Progress' },
];

export default function BottomNav() {
  const { user } = useAuth();
  const location = useLocation();
  if (!user || user.onboardingDone === false || location.pathname === '/onboarding') return null;

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-gray-950/95 backdrop-blur border-t border-white/10 px-1 pb-[env(safe-area-inset-bottom)]">
      <div className="grid grid-cols-5 py-1">
        {tabs.map(({ to, icon: Icon, label }) => {
          const active = location.pathname === to;
          return (
            <Link key={to} to={to} aria-current={active ? "page" : undefined} className={`flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-xl transition-all ${active ? 'text-blue-400' : 'text-gray-300'}`}>
              <Icon size={20} className={to === '/speaking' ? 'text-blue-300' : active ? 'scale-110' : ''} />
              <span className="text-[11px] font-medium">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
