import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import './Sidebar.css';

const ICONS = {
  dashboard: '⊞',
  startup: '🚀',
  ideas: '💡',
  ai: '✨',
  tasks: '✓',
  docs: '📄',
  mentors: '🎓',
  funding: '💰',
  requests: '📬',
  profile: '👤',
  discover: '🔍',
  interests: '⭐',
  users: '👥',
  startups: '🏢',
  logs: '📋',
  logout: '↩',
  notifications: '🔔',
};

const NAV_ITEMS = {
  Founder: [
    { to: '/founder/dashboard', icon: 'dashboard', label: 'Dashboard' },
    { to: '/founder/startup', icon: 'startup', label: 'My Startup' },
    { to: '/founder/ideas', icon: 'ideas', label: 'Ideas' },
    { to: '/founder/ai-analysis', icon: 'ai', label: 'AI Analysis' },
    { to: '/founder/tasks', icon: 'tasks', label: 'Tasks & Milestones' },
    { to: '/founder/documents', icon: 'docs', label: 'Documents' },
    { to: '/founder/mentors', icon: 'mentors', label: 'Mentors' },
    { to: '/founder/funding', icon: 'funding', label: 'Investors' },
  ],
  Mentor: [
    { to: '/mentor/dashboard', icon: 'dashboard', label: 'Dashboard' },
    { to: '/mentor/requests', icon: 'requests', label: 'Requests' },
    { to: '/mentor/profile', icon: 'profile', label: 'My Profile' },
  ],
  Investor: [
    { to: '/investor/dashboard', icon: 'dashboard', label: 'Dashboard' },
    { to: '/investor/discover', icon: 'discover', label: 'Discover Startups' },
    { to: '/investor/profile', icon: 'profile', label: 'My Profile' },
  ],
  Admin: [
    { to: '/admin/dashboard', icon: 'dashboard', label: 'Dashboard' },
    { to: '/admin/users', icon: 'users', label: 'Users' },
    { to: '/admin/startups', icon: 'startups', label: 'Startups' },
    { to: '/admin/logs', icon: 'logs', label: 'Activity Logs' },
  ],
};

export default function Sidebar({ collapsed, onToggle }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const items = NAV_ITEMS[user?.role] || [];

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out.');
    navigate('/login');
  };

  return (
    <aside className={`sidebar ${collapsed ? 'sidebar--collapsed' : ''}`}>
      {/* Logo */}
      <div className="sidebar__logo">
        <span className="sidebar__logo-icon">✦</span>
        {!collapsed && <span className="sidebar__logo-text">StartAI</span>}
      </div>

      {/* Role badge */}
      {!collapsed && (
        <div className="sidebar__role">
          <span className="sidebar__role-name">{user?.name}</span>
          <span className="sidebar__role-badge">{user?.role}</span>
        </div>
      )}

      {/* Nav */}
      <nav className="sidebar__nav">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`
            }
            title={collapsed ? item.label : undefined}
          >
            <span className="sidebar__icon">{ICONS[item.icon]}</span>
            {!collapsed && <span className="sidebar__label">{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div className="sidebar__bottom">
        <button
          className="sidebar__link sidebar__logout"
          onClick={handleLogout}
          title={collapsed ? 'Logout' : undefined}
        >
          <span className="sidebar__icon">{ICONS.logout}</span>
          {!collapsed && <span className="sidebar__label">Logout</span>}
        </button>
      </div>
    </aside>
  );
}
