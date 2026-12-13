import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from './context/AuthContext';
import AppLayout from './components/layout/AppLayout';
import LoginPage from './pages/LoginPage';
import ClientsPage from './pages/ClientsPage';
import ClientDetailPage from './pages/ClientDetailPage';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading)
    return <div className='p-8 text-sm text-slate-500'>Memuat...</div>;
  if (!user) return <Navigate to='/login' replace />;
  return children;
}

const Placeholder = ({ title }) => (
  <div className='bg-white border border-slate-200 rounded-xl p-6'>
    <h1 className='text-lg font-semibold text-slate-900'>{title}</h1>
    <p className='text-sm text-slate-500 mt-1'>Coming soon.</p>
  </div>
);

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position='top-right' richColors />
        <Routes>
          <Route path='/login' element={<LoginPage />} />
          <Route
            path='/'
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route
              index
              element={<Placeholder title='Dasbor Target Funding' />}
            />
            <Route path='nasabah' element={<ClientsPage />} />
            <Route path='nasabah/:id' element={<ClientDetailPage />} />
            <Route
              path='tindak-lanjut'
              element={<Placeholder title='Tindak Lanjut' />}
            />
            <Route
              path='pengaturan'
              element={<Placeholder title='Pengaturan Cabang' />}
            />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
