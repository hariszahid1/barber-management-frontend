import { useEffect, useState } from 'react';
import api from '../api/client';

// Sidebar badge counts; refreshed when pages fire 'counts:refresh'.
export default function useBadgeCounts(role) {
  const [counts, setCounts] = useState({ pendingRequests: 0, pendingBarbers: 0 });

  useEffect(() => {
    const load = async () => {
      try {
        if (role === 'barber') {
          const { data } = await api.get('/appointments/mine', { params: { status: 'pending' } });
          setCounts((c) => ({ ...c, pendingRequests: data.appointments.length }));
        } else if (role === 'admin') {
          const { data } = await api.get('/admin/barbers');
          setCounts((c) => ({ ...c, pendingBarbers: data.profiles.filter((p) => !p.isApproved).length }));
        }
      } catch {
        /* badge is best effort */
      }
    };
    load();
    window.addEventListener('counts:refresh', load);
    return () => window.removeEventListener('counts:refresh', load);
  }, [role]);

  return counts;
}
