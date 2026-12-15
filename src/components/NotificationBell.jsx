import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { homeFor, useAuth } from '../context/AuthContext';
import { timeAgo } from '../lib/format';
import { Icon, Menu, Skeleton } from './ui';

export default function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState(null);
  const [unread, setUnread] = useState(0);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications');
      setItems(data.notifications);
      setUnread(data.unread);
    } catch {
      setItems((x) => x || []);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(() => document.visibilityState === 'visible' && load(), 45000);
    window.addEventListener('notifications:refresh', load);
    return () => {
      clearInterval(t);
      window.removeEventListener('notifications:refresh', load);
    };
  }, [load]);

  const markAll = async () => {
    setUnread(0);
    setItems((list) => list?.map((n) => ({ ...n, read: true })));
    await api.patch('/notifications/read-all').catch(() => {});
  };

  const open = async (n, close) => {
    close();
    if (!n.read) {
      setUnread((u) => Math.max(0, u - 1));
      setItems((list) => list.map((x) => (x._id === n._id ? { ...x, read: true } : x)));
      api.patch(`/notifications/${n._id}/read`).catch(() => {});
    }
    if (n.appointment) {
      navigate(user.role === 'barber' ? '/barber/appointments' : user.role === 'admin' ? '/admin/appointments' : '/appointments');
    } else if (n.type === 'barber_registered') navigate('/admin/barbers');
    else navigate(homeFor(user));
  };

  return (
    <Menu
      className="notif-menu"
      trigger={({ toggle }) => (
        <button
          type="button"
          className="icon-btn"
          aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
          onClick={() => {
            toggle();
            load();
          }}
        >
          <Icon name="bell" />
          {unread > 0 && <span className="dot-count">{unread > 9 ? '9+' : unread}</span>}
        </button>
      )}
    >
      {({ close }) => (
        <>
          <div className="notif-head">
            <strong>Notifications</strong>
            <span className="spacer" />
            {unread > 0 && (
              <button type="button" className="link small" onClick={markAll}>
                Mark all read
              </button>
            )}
          </div>
          <div className="notif-list">
            {!items ? (
              <div className="stack" style={{ padding: 16 }}>
                <Skeleton h={40} />
                <Skeleton h={40} />
              </div>
            ) : !items.length ? (
              <div className="empty" style={{ padding: '32px 16px' }}>
                <div className="empty-icon">
                  <Icon name="bell" />
                </div>
                <p>You are all caught up. Booking updates will show here.</p>
              </div>
            ) : (
              items.map((n) => (
                <div
                  key={n._id}
                  role="button"
                  tabIndex={0}
                  className={`notif-item ${n.read ? '' : 'unread'}`}
                  onClick={() => open(n, close)}
                  onKeyDown={(e) => e.key === 'Enter' && open(n, close)}
                >
                  <span className="notif-dot" />
                  <div>
                    <div className="notif-title">{n.title}</div>
                    <div className="notif-msg">{n.message}</div>
                    <div className="notif-time">{timeAgo(n.createdAt)}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </Menu>
  );
}
