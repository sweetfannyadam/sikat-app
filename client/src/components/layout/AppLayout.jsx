import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  CalendarClock,
  Settings,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const navItems = [
  { to: '/', label: 'Dasbor', icon: LayoutDashboard },
  { to: '/nasabah', label: 'Nasabah', icon: Users },
  { to: '/tindak-lanjut', label: 'Tindak Lanjut', icon: CalendarClock },
];

export default function AppLayout() {
  const { user, logout } = useAuth();

  return (
    <div className='min-h-screen flex bg-slate-50/50'>
      <aside className='w-60 bg-white border-r border-slate-200 flex flex-col justify-between p-4'>
        <div>
          <div className='flex items-center gap-2.5 px-2 py-2 mb-6'>
            <div className='w-8 h-8 rounded-lg bg-indigo-600 text-white font-bold flex items-center justify-center text-sm'>
              S
            </div>
            <div>
              <p className='text-sm font-semibold text-slate-900 leading-none'>
                SIKAT
              </p>
              <p className='text-xs text-slate-500 mt-0.5'>
                Funding Management
              </p>
            </div>
          </div>

          <nav className='space-y-1'>
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Icon className='w-4 h-4' />
                {label}
              </NavLink>
            ))}

            {['KACAB', 'BFTM'].includes(user?.role) && (
              <NavLink
                to='/pengaturan'
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Settings className='w-4 h-4' />
                Pengaturan
              </NavLink>
            )}
          </nav>
        </div>

        <div className='border-t border-slate-200 pt-3'>
          <div className='px-2 mb-2'>
            <p className='text-sm font-medium text-slate-900 truncate'>
              {user?.full_name}
            </p>
            <p className='text-xs text-slate-500'>{user?.role}</p>
          </div>
          <button
            onClick={logout}
            className='w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer'
          >
            <LogOut className='w-4 h-4' />
            Keluar
          </button>
        </div>
      </aside>

      <main className='flex-1 overflow-auto'>
        <div className='max-w-6xl mx-auto p-6'>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
