import React, { useState } from 'react';
import Sidebar from './Sidebar';
import DashboardHeader from './DashboardHeader';
import Footer from './Footer';
import { useAuth } from '../context/AuthContext';

export default function DashboardLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { isAdmin } = useAuth();

  const toggleSidebar = () => setSidebarOpen(prev => !prev);
  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className={`dashboard-layout${isAdmin ? ' admin-portal' : ''}`}>
      {/* Fixed/Collapsible Left Sidebar cleanly scoped by User/Admin role */}
      <Sidebar isOpen={sidebarOpen} onClose={closeSidebar} />

      {/* Main Content Area on Right */}
      <div className="dashboard-main-area">
        {/* Top Header scoped by User/Admin role */}
        <DashboardHeader onToggleSidebar={toggleSidebar} />

        {/* Dynamic Page Content Body */}
        <main className="dashboard-content-body">
          {children}
        </main>

        <Footer />
      </div>
    </div>
  );
}
