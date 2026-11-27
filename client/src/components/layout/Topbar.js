import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';
import './Topbar.css';

export default function Topbar({ onToggleSidebar, pageTitle }) {
  const { user } = useAuth();
  const [notifs, setNotifs] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [unread, setUnread] = useState(0);
  const ref = useRef();

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setShowNotifs(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      setNotifs(res.data.notifications || []);
      setUnread(res.data.unread_count || 0);
    } catch {}
  };

  const markAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setUnread(0);
      setNotifs((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch {}
  };

  const avatar = user?.name?.charAt(0).toUpperCase() || '?';

  return (
    <header className="topbar">
      <div className="topbar__left">
        <button className="topbar__menu-btn" onClick={onToggleSidebar} aria-label="Toggle sidebar">
          ☰
        </button>
        {pageTitle && <h1 className="topbar__title">{pageTitle}</h1>}
      </div>

      <div className="topbar__right">
        {/* Notifications */}
        <div className="topbar__notif-wrap" ref={ref}>
          <button
            className="topbar__icon-btn"
            onClick={() => setShowNotifs((v) => !v)}
            aria-label="Notifications"
          >
            🔔
            {unread > 0 && <span className="topbar__badge">{unread > 9 ? '9+' : unread}</span>}
          </button>

          {showNotifs && (
            <div className="notif-dropdown">
              <div className="notif-header">
                <span>Notifications</span>
                {unread > 0 && (
                  <button className="notif-read-all" onClick={markAllRead}>
                    Mark all read
                  </button>
                )}
              </div>
              <div className="notif-list">
                {notifs.length === 0 ? (
                  <div className="notif-empty">No notifications</div>
                ) : (
                  notifs.slice(0, 10).map((n) => (
                    <div key={n.notif_id} className={`notif-item ${!n.is_read ? 'notif-item--unread' : ''}`}>
                      <p className="notif-msg">{n.message}</p>
                      <span className="notif-time">
                        {new Date(n.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Avatar */}
        <div className="topbar__avatar" title={user?.name}>
          {avatar}
        </div>
      </div>
    </header>
  );
}
