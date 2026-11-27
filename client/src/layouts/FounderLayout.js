import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import Topbar from '../components/layout/Topbar';
import '../styles/components.css';
import './Layout.css';

const TITLES = {
  '/founder/dashboard': 'Dashboard',
  '/founder/startup': 'Startup Profile',
  '/founder/ideas': 'Ideas',
  '/founder/ai-analysis': 'AI Analysis',
  '/founder/tasks': 'Tasks & Milestones',
  '/founder/documents': 'Documents',
  '/founder/mentors': 'Mentors',
  '/founder/funding': 'Investors & Funding',
};

export default function FounderLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const { pathname } = useLocation();

  return (
    <div className="app-layout">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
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
