import { useEffect, useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  FolderKanban, 
  Target as TargetIcon, 
  FileBox, 
  LogOut,
  Menu,
  X,
  User
} from 'lucide-react';
import { supabase, getSimulatedMode, setSimulatedMode } from '../lib/supabase';
import { cn } from '../lib/utils';

const navigation = [
  { name: 'Dashboard', href: '/app/dashboard', icon: LayoutDashboard },
  { name: 'Kategori Program', href: '/app/kategori', icon: FolderKanban },
  { name: 'Program', href: '/app/program', icon: FolderKanban },
  { name: 'Target', href: '/app/target', icon: TargetIcon },
  { name: 'Laporan', href: '/app/laporan', icon: FileBox },
];

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isSimulated, setIsSimulated] = useState(getSimulatedMode());
  const navigate = useNavigate();

  useEffect(() => {
    const handleModeChange = () => {
      setIsSimulated(getSimulatedMode());
    };
    window.addEventListener('simopro_mode_changed', handleModeChange);
    return () => window.removeEventListener('simopro_mode_changed', handleModeChange);
  }, []);

  const handleToggleMode = () => {
    const nextMode = !isSimulated;
    setSimulatedMode(nextMode);
    setIsSimulated(nextMode);
    window.location.reload();
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        navigate('/login');
      } else {
        setUserEmail(session.user.email ?? 'admin');
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        navigate('/login');
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex h-screen overflow-hidden bg-transparent font-sans">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-gray-900/40 backdrop-blur-sm md:hidden transition-opacity" 
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar Content */}
      <div className={cn(
        "fixed inset-y-0 left-0 z-50 w-72 md:w-64 flex-shrink-0 bg-[#0f172a] shadow-2xl border-r border-white/10 transform transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] flex flex-col overflow-hidden md:static md:translate-x-0 md:rounded-none",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex items-center justify-between h-20 px-6 bg-[#0f172a] border-b border-white/10">
          <div className="flex items-center gap-3">
             <div className="bg-gradient-to-br from-red-500 to-orange-600 p-2 rounded-xl shadow-lg shadow-red-500/30">
              <TargetIcon className="h-6 w-6 text-white" strokeWidth={2.5} />
            </div>
            <span className="text-xl font-display font-bold tracking-wide text-white">SIMOPRO</span>
          </div>
          <button className="md:hidden p-2 text-slate-400 hover:text-white transition-colors" onClick={() => setSidebarOpen(false)}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-4 py-6 border-b border-white/5">
           <div className="flex items-center gap-3 bg-white/5 p-3 rounded-2xl border border-white/10">
             <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center shadow-lg flex-shrink-0">
               <User className="h-5 w-5 text-white" />
             </div>
             <div className="flex-1 min-w-0">
               <p className="text-sm font-semibold font-display text-white truncate">Administrator</p>
               <p className="text-xs text-slate-400 truncate">{userEmail}</p>
             </div>
           </div>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-2 overflow-y-auto">
          {navigation.map((item) => (
            <NavLink
              key={item.name}
              to={item.href}
              className={({ isActive }) =>
                cn(
                  isActive 
                    ? 'bg-gradient-to-r from-red-500 to-orange-500 text-white shadow-lg shadow-red-500/25' 
                    : 'text-slate-400 hover:bg-white/5 hover:text-white',
                  'group flex items-center px-4 py-3.5 text-sm font-medium rounded-xl transition-all duration-200'
                )
              }
            >
              <item.icon className={cn("mr-3 flex-shrink-0 h-5 w-5 transition-colors duration-200")} aria-hidden="true" />
              {item.name}
            </NavLink>
          ))}
        </nav>
        
        <div className="p-4 mt-auto border-t border-white/10 space-y-4">
          {import.meta.env.VITE_API_SOURCE === 'laravel' && (
            <div className="bg-white/5 rounded-2xl border border-white/10 p-3 flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                  Database Source
                </span>
                <span className={`inline-block px-1.5 py-0.5 rounded text-[8px] font-bold uppercase ${
                  isSimulated ? 'bg-amber-500/10 text-amber-400 border border-amber-500/25' : 'bg-orange-500/10 text-orange-400 border border-orange-500/25'
                }`}>
                  {isSimulated ? 'Simulasi' : 'Laragon'}
                </span>
              </div>
              <p className="text-xs text-white font-semibold flex items-center gap-1.5">
                {isSimulated ? '⚡ Mode Simulasi Aktif' : '🔌 Laragon Terkoneksi'}
              </p>
              <button
                type="button"
                onClick={handleToggleMode}
                className="text-[10px] text-red-400 hover:text-red-300 font-bold underline cursor-pointer text-left self-start mt-1 transition-colors"
              >
                {isSimulated ? '🔗 Pindah ke Laragon Nyata' : '💡 Pindah ke Mode Simulasi'}
              </button>
            </div>
          )}

          <button
            onClick={handleLogout}
            className="flex w-full items-center px-4 py-3.5 text-sm font-medium text-slate-400 hover:text-red-400 focus:outline-none transition-all duration-200 rounded-xl hover:bg-red-500/10"
          >
            <LogOut className="h-5 w-5 mr-3" />
            Keluar Aplikasi
          </button>
          <div className="mt-4 text-center text-xs text-slate-500/70 font-mono tracking-wider">
            created by @kusnadi_igf
            <br />
            version 01.0.126
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden md:pl-0 bg-[#f8fafc]">
        {/* Top Header Mobile (Hidden on Desktop since sidebar is prominent) */}
        <header className="bg-white/80 backdrop-blur-xl border-b border-gray-200/50 z-10 md:hidden sticky top-0">
          <div className="flex items-center justify-between h-16 px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-red-500 to-orange-600 p-1.5 rounded-lg shadow-sm">
                <TargetIcon className="h-5 w-5 text-white" strokeWidth={2.5} />
              </div>
              <span className="text-lg font-display font-bold text-gray-900">SIMOPRO</span>
            </div>
            <button
              className="p-2 rounded-full text-gray-500 hover:bg-gray-100 focus:outline-none transition-colors"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-6 w-6" />
            </button>
          </div>
        </header>

        {/* Main Content Body */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 w-full xl:max-w-7xl mx-auto">
          <div className="h-full min-h-[calc(100vh-4rem)] md:min-h-[calc(100vh-4rem)] rounded-[2rem] bg-white shadow-xl shadow-slate-200/50 border border-slate-100 p-6 md:p-8 lg:p-10 flex flex-col overflow-x-hidden relative">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
