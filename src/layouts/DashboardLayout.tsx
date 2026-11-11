import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Bot } from 'lucide-react';
import { Header } from '../components/layout/Header';
import { Sidebar } from '../components/layout/Sidebar';
import { MobileNavBar } from '../components/layout/MobileNavBar';
import { EmergencyBanner } from '../components/layout/EmergencyBanner';
import { ToastContainer } from '../components/common/ToastContainer';
import { SensorDetailModal } from '../components/sensors/SensorDetailModal';
import { AIAssistantDrawer } from '../components/ai/AIAssistantDrawer';
import { NotificationCenter } from '../components/layout/NotificationCenter';
import { useSimulation } from '../context/SimulationContext';

export const DashboardLayout: React.FC = () => {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { isAiDrawerOpen, setIsAiDrawerOpen, isNotificationOpen, setIsNotificationOpen } = useSimulation();

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-800 antialiased overflow-x-hidden selection:bg-violet-600 selection:text-white">
      {/* Fixed Sidebar Navigation: Anchored strictly in position */}
      <Sidebar
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
      />

      {/* Main Content Viewport with dynamic margin matching fixed sidebar width */}
      <div
        className={`flex-1 flex flex-col min-w-0 pb-16 md:pb-0 transition-all duration-300 ${
          sidebarCollapsed ? 'md:pl-18' : 'md:pl-64'
        }`}
      >
        <Header onToggleSidebarMobile={() => setMobileSidebarOpen(!mobileSidebarOpen)} />
        <EmergencyBanner />

        <main className="flex-1 p-3.5 sm:p-5 md:p-6 overflow-y-auto">
          <Outlet />
        </main>

        {/* Global Sensor Inspection Drawer / Modal */}
        <SensorDetailModal />

        {/* AI Decision Support Slide-over */}
        <AIAssistantDrawer
          isOpen={isAiDrawerOpen}
          onClose={() => setIsAiDrawerOpen(false)}
        />

        {/* Real-time Notifications & Email Relay Slide-over */}
        <NotificationCenter
          isOpen={isNotificationOpen}
          onClose={() => setIsNotificationOpen(false)}
        />

        {/* Real-time Toast Notifications */}
        <ToastContainer />

        {/* Mobile Bottom Tab Bar */}
        <MobileNavBar onOpenMoreMenu={() => setMobileSidebarOpen(true)} />
      </div>

      {/* Floating AI Assistant Icon (Fixed at right bottom of each and every page, does not get scrolled) */}
      <button
        type="button"
        onClick={() => setIsAiDrawerOpen(true)}
        className="fixed bottom-5 right-5 z-40 p-3.5 rounded-full bg-gradient-to-br from-violet-600 via-indigo-600 to-blue-600 text-white shadow-xl shadow-violet-500/30 border-2 border-white hover:scale-110 active:scale-95 transition-all duration-200 cursor-pointer flex items-center justify-center no-print group hover:shadow-violet-600/40"
        title="SafeBend AI Assistant"
        aria-label="Open AI Assistant"
      >
        <Bot className="w-5 h-5 text-white group-hover:rotate-12 transition-transform" />
        <span className="absolute -top-0.5 -right-0.5 flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500 border-2 border-white" />
        </span>
      </button>
    </div>
  );
};
