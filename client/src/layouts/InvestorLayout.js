import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import Topbar from '../components/layout/Topbar';
import '../styles/components.css';
import './Layout.css';

const TITLES = {
  '/investor/dashboard': 'Dashboard',
  '/investor/discover': 'Discover Startups',
  '/investor/profile': 'My Profile',
};

export default function InvestorLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const { pathname } = useLocation();

  return (
    <div className="app-layout">
      <Sidebar collapsed={collapsed} />
      <div className="app-main">
        <Topbar
          onToggleSidebar={() => setCollapsed((v) => !v)}
          pageTitle={TITLES[pathname] || 'StartAI'}
        />
        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
