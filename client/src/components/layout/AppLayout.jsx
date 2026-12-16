import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Drawer, Burger } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import {
  LayoutDashboard,
  Users,
  CalendarClock,
  Settings,
  LogOut,
  CornerDownRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../lib/api';

const PRIVILEGED_ROLES = ['BM'];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [opened, { toggle, close }] = useDisclosure(false);
  const [activeClientName, setActiveClientName] = useState('');

  const clientMatch = location.pathname.match(/^\/nasabah\/([^/]+)$/);
  const activeClientId = clientMatch ? clientMatch[1] : null;

  // Tutup drawer otomatis saat pindah halaman di HP
  useEffect(() => {
    close();
  }, [location.pathname]);

  useEffect(() => {
    if (!activeClientId) {
      setActiveClientName('');
      return;
    }
    apiFetch(`/clients/${activeClientId}`)
      .then((res) => setActiveClientName(res.data?.name || 'Detail Nasabah'))
      .catch(() => setActiveClientName('Detail Nasabah'));
  }, [activeClientId]);

  const linkClass = (isActive) =>
    `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-indigo-50 text-indigo-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  const sidebarContent = (
    <div className='h-full flex flex-col justify-between'>
      <div>
        <div className='flex items-center gap-2.5 px-2 py-2 mb-6'>
          <div className='w-8 h-8 rounded-lg bg-indigo-600 text-white font-bold flex items-center justify-center text-sm shrink-0'>
            S
          </div>
          <div>
            <p className='text-sm font-semibold text-slate-900 leading-none'>
              SIKAT
            </p>
            <p className='text-xs text-slate-500 mt-0.5'>
              Sistem Kunjungan & Akuisisi Terpadu
            </p>
          </div>
        </div>

        <nav className='space-y-1'>
          <NavLink to='/' end className={({ isActive }) => linkClass(isActive)}>
            <LayoutDashboard className='w-4 h-4' />
            Dashboard
          </NavLink>

          <div>
            <NavLink
              to='/nasabah'
              end
              className={({ isActive }) => linkClass(isActive)}
            >
              <Users className='w-4 h-4' />
              Clients & Pipeline
            </NavLink>

            {activeClientId && (
              <div className='ml-4 pl-3 mt-1 border-l-2 border-indigo-200'>
                <div className='flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-indigo-50/70 text-indigo-700 text-xs font-medium'>
                  <CornerDownRight className='w-3.5 h-3.5 shrink-0' />
                  <span className='truncate'>
                    {activeClientName || 'Memuat...'}
                  </span>
                </div>
              </div>
            )}
          </div>

          <NavLink
            to='/tindak-lanjut'
            className={({ isActive }) => linkClass(isActive)}
          >
            <CalendarClock className='w-4 h-4' />
            Action Items
          </NavLink>

          {PRIVILEGED_ROLES.includes(user?.role) && (
            <NavLink
              to='/pengaturan'
              className={({ isActive }) => linkClass(isActive)}
            >
              <Settings className='w-4 h-4' />
              Branch Settings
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
          style={{ cursor: 'pointer' }}
          onClick={logout}
          className='w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer'
        >
          <LogOut className='w-4 h-4' />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className='min-h-screen flex flex-col md:flex-row bg-slate-50/50'>
      {/* Top Bar Khusus Mobile */}
      <header className='md:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-30'>
        <div className='flex items-center gap-2'>
          <div className='w-7 h-7 rounded-lg bg-indigo-600 text-white font-bold flex items-center justify-center text-xs'>
            S
          </div>
          <span className='text-sm font-semibold text-slate-900'>SIKAT</span>
        </div>
        <Burger
          opened={opened}
          onClick={toggle}
          size='sm'
          aria-label='Toggle navigation'
        />
      </header>

      {/* Drawer Menu Mobile */}
      <Drawer
        opened={opened}
        onClose={close}
        size='260px'
        padding='md'
        withCloseButton={false}
        className='md:hidden'
      >
        {sidebarContent}
      </Drawer>

      {/* Sidebar Permanen Desktop */}
      <aside className='hidden md:block w-64 bg-white border-r border-slate-200 p-4 shrink-0'>
        {sidebarContent}
      </aside>

      <main className='flex-1 min-w-0 overflow-x-hidden'>
        <div className='max-w-6xl mx-auto p-4 sm:p-6'>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
