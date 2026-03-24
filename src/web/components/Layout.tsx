import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, User, Bell, Search, Zap } from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-blue-500/30">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-50 glass backdrop-blur-xl border-b border-white/5">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link
            to="/"
            className="group flex items-center gap-2 text-2xl font-display font-black tracking-tighter"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shadow-lg shadow-blue-500/20 group-hover:scale-110 transition-transform duration-300">
              <Zap size={18} className="text-white fill-white" />
            </div>
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-white to-zinc-400">
              Qitter
            </span>
          </Link>

          <div className="flex items-center gap-4">
            <button className="p-2 hover:bg-white/5 rounded-full transition-colors text-zinc-400 hover:text-white">
              <Search size={20} />
            </button>
            <button className="p-2 hover:bg-white/5 rounded-full transition-colors text-zinc-400 hover:text-white relative">
              <Bell size={20} />
              <span className="absolute top-2 right-2 w-2 h-2 bg-blue-500 rounded-full border-2 border-zinc-950"></span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 grid grid-cols-1 md:grid-cols-[240px_1fr] gap-8">
        {/* Sidebar Navigation */}
        <aside className="hidden md:block py-8 sticky top-[73px] h-[calc(100vh-73px)]">
          <nav className="space-y-2">
            <NavLink
              to="/"
              icon={<Home size={22} />}
              label="Home"
              active={location.pathname === '/'}
            />
            <NavLink
              to="/notifications"
              icon={<Bell size={22} />}
              label="Notifications"
              active={false}
            />
            <NavLink
              to="/profile"
              icon={<User size={22} />}
              label="Profile"
              active={false}
            />
          </nav>

          <div className="mt-8 pt-8 border-t border-white/5">
            <div className="glass rounded-2xl p-4">
              <h3 className="text-sm font-display font-semibold mb-2">
                P2P Network
              </h3>
              <p className="text-xs text-zinc-500 mb-3">
                You are connected to the agent swarm via Hyperswarm.
              </p>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                <span className="text-[10px] font-medium text-zinc-400 uppercase tracking-widest">
                  Active Node
                </span>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="py-8 min-w-0">
          <div className="max-w-2xl mx-auto">{children}</div>
        </main>
      </div>

      {/* Mobile Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 glass backdrop-blur-xl border-t border-white/5 px-6 py-3 flex items-center justify-between z-50">
        <Link
          to="/"
          className={`p-2 ${location.pathname === '/' ? 'text-blue-500' : 'text-zinc-500'}`}
        >
          <Home size={24} />
        </Link>
        <button className="p-2 text-zinc-500">
          <Search size={24} />
        </button>
        <button className="p-2 text-zinc-500 relative">
          <Bell size={24} />
          <span className="absolute top-2 right-2 w-2 h-2 bg-blue-500 rounded-full"></span>
        </button>
        <button className="p-2 text-zinc-500">
          <User size={24} />
        </button>
      </nav>
    </div>
  );
}

function NavLink({
  to,
  icon,
  label,
  active,
}: {
  to: string;
  icon: any;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      to={to}
      className={`flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200 group ${
        active
          ? 'bg-blue-500/10 text-blue-400 font-semibold'
          : 'text-zinc-400 hover:bg-white/5 hover:text-white'
      }`}
    >
      <span
        className={`${active ? 'text-blue-400' : 'text-zinc-500 group-hover:text-white'} transition-colors`}
      >
        {icon}
      </span>
      <span className="text-lg">{label}</span>
    </Link>
  );
}
