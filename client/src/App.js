import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';

// Public pages
import Home from './pages/Home';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

// Founder pages
import FounderLayout from './layouts/FounderLayout';
import FounderDashboard from './pages/founder/Dashboard';
import StartupProfile from './pages/founder/StartupProfile';
import Ideas from './pages/founder/Ideas';
import AIAnalysis from './pages/founder/AIAnalysis';
import Tasks from './pages/founder/Tasks';
import Documents from './pages/founder/Documents';
import MentorBrowse from './pages/founder/MentorBrowse';
import FundingRequests from './pages/founder/FundingRequests';

// Mentor pages
import MentorLayout from './layouts/MentorLayout';
import MentorDashboard from './pages/mentor/Dashboard';
import MentorRequests from './pages/mentor/Requests';
import MentorProfile from './pages/mentor/Profile';

// Investor pages
import InvestorLayout from './layouts/InvestorLayout';
import InvestorDashboard from './pages/investor/Dashboard';
import DiscoverStartups from './pages/investor/DiscoverStartups';
import InvestorProfile from './pages/investor/Profile';

// Admin pages
import AdminLayout from './layouts/AdminLayout';
import AdminDashboard from './pages/admin/Dashboard';
import AdminUsers from './pages/admin/Users';
import AdminStartups from './pages/admin/Startups';
import AdminLogs from './pages/admin/Logs';

// Loading
import Spinner from './components/ui/Spinner';

function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner fullScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/login" replace />;
  return children;
}

function PublicRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner fullScreen />;
  if (user) {
    const dashMap = {
      Founder: '/founder/dashboard',
      Mentor: '/mentor/dashboard',
      Investor: '/investor/dashboard',
      Admin: '/admin/dashboard',
    };
    return <Navigate to={dashMap[user.role] || '/'} replace />;
  }
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />

      {/* Founder */}
      <Route path="/founder" element={<ProtectedRoute role="Founder"><FounderLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<FounderDashboard />} />
        <Route path="startup" element={<StartupProfile />} />
        <Route path="ideas" element={<Ideas />} />
        <Route path="ai-analysis" element={<AIAnalysis />} />
        <Route path="tasks" element={<Tasks />} />
        <Route path="documents" element={<Documents />} />
        <Route path="mentors" element={<MentorBrowse />} />
        <Route path="funding" element={<FundingRequests />} />
      </Route>

      {/* Mentor */}
      <Route path="/mentor" element={<ProtectedRoute role="Mentor"><MentorLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<MentorDashboard />} />
        <Route path="requests" element={<MentorRequests />} />
        <Route path="profile" element={<MentorProfile />} />
      </Route>

      {/* Investor */}
      <Route path="/investor" element={<ProtectedRoute role="Investor"><InvestorLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<InvestorDashboard />} />
        <Route path="discover" element={<DiscoverStartups />} />
        <Route path="profile" element={<InvestorProfile />} />
      </Route>

      {/* Admin */}
      <Route path="/admin" element={<ProtectedRoute role="Admin"><AdminLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="startups" element={<AdminStartups />} />
        <Route path="logs" element={<AdminLogs />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,
            style: { fontFamily: 'Inter, sans-serif', fontSize: '14px' },
          }}
        />
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
