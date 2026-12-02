import { useEffect, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import api from '../api/axios';

export default function ProtectedRoute() {
  const [status, setStatus] = useState('checking'); // 'checking' | 'authorized' | 'unauthorized'

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setStatus('unauthorized');
      return;
    }

    let active = true;
    api
      .get('/auth/me')
      .then((res) => {
        if (!active) return;
        if (res.data?.user?.role === 'admin') {
          setStatus('authorized');
        } else {
          setStatus('unauthorized');
        }
      })
      .catch(() => {
        if (active) setStatus('unauthorized');
      });

    return () => {
      active = false;
    };
  }, []);

  if (status === 'checking') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-sm">
        Verifying admin session...
      </div>
    );
  }

  if (status === 'unauthorized') {
    return <Navigate to="/admin/login" replace />;
  }

  return <Outlet />;
}