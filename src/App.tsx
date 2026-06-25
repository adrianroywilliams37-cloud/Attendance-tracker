import React, { useState, useEffect } from 'react';
import { AttendanceProvider, useAttendance } from './context/AttendanceContext';
import { Dashboard } from './components/Dashboard';
import { CalendarView } from './components/CalendarView';
import { Timetable } from './components/Timetable';
import { Analytics } from './components/Analytics';
import { Settings } from './components/Settings';
import { LockScreen } from './components/LockScreen';
import { Notifications } from './components/Notifications';
import { 
  LayoutDashboard, 
  Calendar, 
  Clock, 
  BarChart3, 
  Settings as SettingsIcon,
  Sun,
  Moon,
  Bell,
  Cloud,
  CloudOff,
  RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

function AppContent() {
  const { settings, updateSettings, loading, isLocked, notifications, currentUser, syncing, isOnline, pendingSync, triggerSync } = useAttendance();
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  // Set default tab on startup
  useEffect(() => {
    if (!loading && settings.defaultTab) {
      setActiveTab(settings.defaultTab);
    }
  }, [loading, settings.defaultTab]);

  if (loading) {
    return (
      <div className="fixed inset-0 bg-zinc-50 dark:bg-zinc-950 flex flex-col items-center justify-center p-6">
        <div className="relative flex flex-col items-center">
          <div className="w-16 h-16 border-4 border-indigo-500/30 border-t-indigo-600 rounded-full animate-spin mb-4" />
          <h2 className="text-zinc-800 dark:text-zinc-200 font-bold text-lg animate-pulse">Initializing Portal</h2>
          <p className="text-zinc-400 dark:text-zinc-500 text-xs mt-1">Securing offline vault & sync status...</p>
        </div>
      </div>
    );
  }

  // If PIN passcode / biometric is locked, display the LockScreen. No other UI will load.
  if (isLocked) {
    return <LockScreen />;
  }

  // Render the selected view component
  const renderTabContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'calendar':
        return <CalendarView />;
      case 'timetable':
        return <Timetable />;
      case 'analytics':
        return <Analytics />;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard />;
    }
  };

  const getTabIcon = (tabName: string) => {
    switch (tabName) {
      case 'dashboard': return <LayoutDashboard className="w-5 h-5" />;
      case 'calendar': return <Calendar className="w-5 h-5" />;
      case 'timetable': return <Clock className="w-5 h-5" />;
      case 'analytics': return <BarChart3 className="w-5 h-5" />;
      case 'settings': return <SettingsIcon className="w-5 h-5" />;
      default: return <LayoutDashboard className="w-5 h-5" />;
    }
  };

  const getTabLabel = (tabName: string) => {
    switch (tabName) {
      case 'dashboard': return 'Home';
      case 'calendar': return 'Calendar';
      case 'timetable': return 'Timetable';
      case 'analytics': return 'Analytics';
      case 'settings': return 'Settings';
      default: return tabName;
    }
  };

  const unreadNotifCount = notifications.filter(n => !n.read).length;

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex flex-col transition-colors duration-250">
      
      {/* Top Application Bar */}
      <header className="sticky top-0 z-40 bg-white/85 dark:bg-zinc-950/80 backdrop-blur-md border-b border-zinc-100 dark:border-zinc-900 px-5 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* Circular launcher style logo */}
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-600 to-indigo-500 flex items-center justify-center text-white font-extrabold text-sm shadow-md shadow-indigo-500/20">
            A
          </div>
          <div>
            <h1 className="font-extrabold text-sm text-zinc-900 dark:text-white tracking-tight">Attendance</h1>
            <span className="text-[9px] text-zinc-400 font-bold block leading-none mt-0.5">Standalone Vault</span>
          </div>
        </div>

        {/* Quick action controls */}
        <div className="flex items-center gap-2">
          {/* Cloud Synchronization Status Indicator */}
          <button
            onClick={() => currentUser && isOnline && triggerSync()}
            disabled={syncing || !currentUser || !isOnline}
            className={`p-1.5 rounded-xl transition flex items-center ${
              currentUser && isOnline && !syncing ? 'hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer text-zinc-600 dark:text-zinc-300' : 'text-zinc-400 cursor-default'
            }`}
          >
            {syncing ? (
              <RefreshCw className="w-4.5 h-4.5 text-indigo-500 animate-spin" title="Syncing with Google Drive..." />
            ) : !isOnline ? (
              <CloudOff className="w-4.5 h-4.5 text-amber-500" title="Device offline. Actions will sync when online." />
            ) : currentUser ? (
              pendingSync ? (
                <div className="relative">
                  <Cloud className="w-4.5 h-4.5 text-indigo-500" title="Unsynchronized changes. Click to sync." />
                  <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-indigo-500 rounded-full animate-pulse" />
                </div>
              ) : (
                <Cloud className="w-4.5 h-4.5 text-emerald-500" title="All changes saved to Google Drive" />
              )
            ) : (
              <CloudOff className="w-4.5 h-4.5 text-zinc-400" title="Offline mode: Sign in to sync data" />
            )}
          </button>

          {/* Dynamic Theme quick switcher */}
          <button
            onClick={() => updateSettings({ theme: settings.theme === 'light' ? 'dark' : 'light' })}
            className="p-2 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 rounded-xl text-zinc-600 dark:text-zinc-300 transition"
            title="Toggle color theme"
          >
            {settings.theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>

          {/* Bell Notification dropdown button */}
          <button
            onClick={() => setIsNotifOpen(true)}
            className="p-2 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 rounded-xl text-zinc-600 dark:text-zinc-300 transition relative"
            title="Notification alerts"
          >
            <Bell className="w-4 h-4" />
            {unreadNotifCount > 0 && (
              <span className="absolute top-1 right-1.5 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-white dark:ring-zinc-950 animate-bounce" />
            )}
          </button>
        </div>
      </header>

      {/* Main Content Stage */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4.5 py-6 pb-28">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
          >
            {renderTabContent()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Slide-out Notification Drawer */}
      <Notifications isOpen={isNotifOpen} onClose={() => setIsNotifOpen(false)} />

      {/* Sticky Bottom Navigation Bar (arranged by customizable order!) */}
      <nav className="fixed bottom-0 inset-x-0 z-40 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-lg border-t border-zinc-150 dark:border-zinc-900 px-4 py-2.5 pb-safe">
        <div className="max-w-md mx-auto flex items-center justify-around gap-1.5">
          {settings.tabOrder.map((tab) => {
            const isSelected = activeTab === tab;
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex flex-col items-center justify-center py-1 px-3 rounded-2xl relative transition-all duration-150 ${
                  isSelected 
                    ? 'text-indigo-600 dark:text-indigo-400' 
                    : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200'
                }`}
              >
                {/* Active Indicator Background */}
                {isSelected && (
                  <motion.div
                    layoutId="active-tab-indicator"
                    className="absolute inset-0 bg-indigo-50 dark:bg-indigo-950/20 rounded-2xl -z-10"
                    transition={{ type: 'spring', damping: 20, stiffness: 300 }}
                  />
                )}
                
                {getTabIcon(tab)}
                <span className="text-[9px] font-bold mt-1 tracking-tight">
                  {getTabLabel(tab)}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <AttendanceProvider>
      <AppContent />
    </AttendanceProvider>
  );
}
