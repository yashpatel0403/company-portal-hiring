import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import api from '../api/axios';

export default function ProtectedRoute() {
  const location = useLocation();
  const [status, setStatus] = useState('checking'); // 'checking' | 'authorized' | 'unauthorized'

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setStatus('unauthorized');
      return;
    }

    let active = true;
    setStatus('checking');

    api
      .get('/auth/me')
      .then((res) => {
        if (!active) return;
        if (res.data?.user?.role === 'admin') {
          setStatus('authorized');
        } else {
          localStorage.removeItem('token');
          setStatus('unauthorized');
        }
      })
      .catch(() => {
        if (!active) return;
        localStorage.removeItem('token');
        setStatus('unauthorized');
      });

    return () => {
      active = false;
    };
  }, [location.pathname]);

  if (status === 'checking') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-sm">
        Verifying admin session...
      </div>
    );
  }

  if (status === 'unauthorized') {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}