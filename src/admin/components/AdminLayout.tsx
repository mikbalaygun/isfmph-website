import { useState } from 'react';
import { Outlet } from 'react-router-dom';

import { AdminHeader } from './AdminHeader';
import { Sidebar } from './Sidebar';
import { Toast } from './Toast';

export function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="transition-all duration-300 lg:pl-64">
        <AdminHeader onMenuToggle={() => setSidebarOpen((prev) => !prev)} />

        <main className="p-4 md:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      <Toast />
    </div>
  );
}
