import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { apiFetch } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const activeUserIdRef = useRef(null);

  const fetchUserProfile = async (authUserId) => {
    try {
      const res = await apiFetch('/me');
      activeUserIdRef.current = authUserId;
      setUser(res.user);
    } catch {
      activeUserIdRef.current = null;
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // 1. Cek sesi awal saat aplikasi pertama kali dibuka
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        fetchUserProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    // 2. Pantau perubahan login/logout tanpa mereset halaman saat pindah tab
    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === 'SIGNED_OUT' || !session?.user) {
          activeUserIdRef.current = null;
          setUser(null);
          setLoading(false);
          return;
        }

        // Abaikan TOKEN_REFRESHED atau fokus tab jika user yang login masih orang yang sama
        if (session.user.id === activeUserIdRef.current) {
          return;
        }

        fetchUserProfile(session.user.id);
      },
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  const logout = async () => {
    await supabase.auth.signOut();
    activeUserIdRef.current = null;
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
