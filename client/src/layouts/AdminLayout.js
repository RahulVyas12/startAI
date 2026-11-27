import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import Topbar from '../components/layout/Topbar';
import '../styles/components.css';
import './Layout.css';

const TITLES = {
  '/admin/dashboard': 'Admin Dashboard',
  '/admin/users': 'User Management',
  '/admin/startups': 'Startup Management',
  '/admin/logs': 'Activity Logs',
};

export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const { pathname } = useLocation();

  return (
    <div className="app-layout">
      <Sidebar collapsed={collapsed} />
      <div className="app-main">
        <Topbar
          onToggleSidebar={() => setCollapsed((v) => !v)}
          pageTitle={TITLES[pathname] || 'Admin'}
        />
        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
