import React, { useState } from 'react';
import { useAttendance } from '../context/AttendanceContext';
import { 
  Trash2, 
  Plus, 
  Check, 
  ShieldAlert, 
  Lock, 
  Fingerprint, 
  RotateCcw, 
  ArrowUp, 
  ArrowDown, 
  CloudLightning, 
  CloudOff,
  User,
  LogOut,
  Sparkles,
  RefreshCw,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AuthModal } from './AuthModal';

export const Settings: React.FC = () => {
  const { 
    semesters, 
    addSemester, 
    selectSemester, 
    deleteSemester, 
    clearSemesterData,
    settings,
    updateSettings,
    currentUser,
    signOutUser,
    triggerSync,
    syncing,
    isOnline,
    pendingSync
  } = useAttendance();

  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [newSemesterName, setNewSemesterName] = useState('');
  const [passcodeVal, setPasscodeVal] = useState('');
  const [passcodeSetup, setPasscodeSetup] = useState(false);
  const [scanBiometric, setScanBiometric] = useState(false);

  // Form submission for adding a semester
  const handleAddSemester = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSemesterName.trim()) return;
    addSemester(newSemesterName);
    setNewSemesterName('');
  };

  // Toggle App PIN passcode
  const handleTogglePasscode = () => {
    if (settings.passcodeEnabled) {
      updateSettings({ passcodeEnabled: false, passcode: '' });
      setPasscodeSetup(false);
    } else {
      setPasscodeSetup(true);
      setPasscodeVal('');
    }
  };

  const handleSavePasscode = () => {
    if (passcodeVal.length === 4) {
      updateSettings({ passcodeEnabled: true, passcode: passcodeVal });
      setPasscodeSetup(false);
    }
  };

  // Toggle biometric lock simulation
  const handleToggleBiometric = () => {
    if (settings.biometricEnabled) {
      updateSettings({ biometricEnabled: false });
    } else {
      // Simulate registering face or fingerprint scan
      setScanBiometric(true);
      setTimeout(() => {
        setScanBiometric(false);
        updateSettings({ 
          biometricEnabled: true, 
          biometricRegistered: true 
        });
        if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
      }, 1500);
    }
  };

  // Reorder tabs
  const moveTab = (index: number, direction: 'up' | 'down') => {
    const newOrder = [...settings.tabOrder];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    
    if (targetIndex >= 0 && targetIndex < newOrder.length) {
      const temp = newOrder[index];
      newOrder[index] = newOrder[targetIndex];
      newOrder[targetIndex] = temp;
      updateSettings({ tabOrder: newOrder });
    }
  };

  // Human friendly tab names
  const getTabLabel = (tab: string) => {
    switch(tab) {
      case 'dashboard': return 'Dashboard Overview';
      case 'calendar': return 'Monthly Calendar Logs';
      case 'timetable': return 'Weekly Timetable Planner';
      case 'analytics': return 'Interactive Analytics';
      case 'settings': return 'System Settings';
      default: return tab;
    }
  };

  const activeSem = semesters.find(s => s.isActive);

  return (
    <div id="settings-tab" className="space-y-6 max-w-3xl mx-auto pb-10">
      
      {/* Cloud Synchronization Section */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 p-5 rounded-3xl shadow-sm space-y-4">
        <h3 className="font-extrabold text-zinc-800 dark:text-white text-sm flex items-center gap-1.5">
          <CloudLightning className="w-4 h-4 text-indigo-500" />
          <span>Cloud Storage & Sync (Google Drive)</span>
        </h3>

        {currentUser ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-sm">
                <User className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <span className="text-xs text-zinc-400 font-bold block leading-none">Synced with Google Drive</span>
                <span className="font-bold text-xs text-zinc-800 dark:text-white mt-1 block truncate">
                  {currentUser.email}
                </span>
                {!isOnline ? (
                  <span className="text-[10px] text-amber-500 font-bold mt-0.5 block flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-amber-500 rounded-full" /> Device offline (Sync paused)
                  </span>
                ) : pendingSync ? (
                  <span className="text-[10px] text-indigo-500 font-bold mt-0.5 block flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-pulse" /> Pending sync (local changes queued)
                  </span>
                ) : (
                  <span className="text-[10px] text-emerald-500 font-bold mt-0.5 block flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" /> Active cloud storage backup (All synced)
                  </span>
                )}
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={triggerSync}
                disabled={syncing || !isOnline}
                className="px-3.5 py-2 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-bold text-xs rounded-xl transition flex items-center gap-1.5 border border-zinc-200 dark:border-zinc-700 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                <span>Sync Now</span>
              </button>
              <button
                onClick={signOutUser}
                className="px-3.5 py-2 bg-rose-50 dark:bg-rose-950/20 hover:bg-rose-100 text-rose-600 dark:text-rose-400 font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="p-4.5 bg-indigo-500/5 border border-indigo-500/10 dark:border-indigo-500/5 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1">
              <h4 className="font-bold text-indigo-900 dark:text-indigo-400 text-xs flex items-center gap-1">
                <CloudOff className="w-4 h-4 text-zinc-400" /> Standalone Offline-First Mode
              </h4>
              <p className="text-[11px] text-zinc-500 leading-relaxed max-w-md">
                Your data is saved securely on this device. Sign in with Google to automatically back up your attendance rosters, weekly timetables, and calendars directly to your Google Drive storage.
              </p>
            </div>
            <button
              onClick={() => setIsAuthOpen(true)}
              className="px-4.5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-xs shadow-sm transition shrink-0 cursor-pointer"
            >
              Sign In with Google
            </button>
          </div>
        )}
      </div>

      {/* Semester Configuration */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 p-5 rounded-3xl shadow-sm space-y-4">
        <h3 className="font-extrabold text-zinc-800 dark:text-white text-sm">Semesters Management</h3>
        
        {/* Create Semester Form */}
        <form onSubmit={handleAddSemester} className="flex gap-2 pb-2 border-b border-zinc-100 dark:border-zinc-800">
          <input
            type="text"
            required
            placeholder="e.g. Semester 6"
            value={newSemesterName}
            onChange={e => setNewSemesterName(e.target.value)}
            className="flex-1 px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-white placeholder:text-zinc-400 text-sm focus:outline-none"
          />
          <button
            type="submit"
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl shadow-sm transition shrink-0 cursor-pointer"
          >
            Create Sem
          </button>
        </form>

        {/* Semester selector / list */}
        <div className="space-y-2.5 max-h-[180px] overflow-y-auto pr-1">
          {semesters.map((sem) => (
            <div 
              key={sem.id} 
              className={`p-3 rounded-2xl border flex items-center justify-between gap-3 transition ${
                sem.isActive 
                  ? 'border-indigo-500 bg-indigo-50/20 dark:bg-indigo-950/10' 
                  : 'border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => selectSemester(sem.id)}
                  className={`w-5 h-5 rounded-full flex items-center justify-center border transition ${
                    sem.isActive 
                      ? 'border-indigo-500 bg-indigo-500 text-white' 
                      : 'border-zinc-300 dark:border-zinc-700'
                  }`}
                >
                  {sem.isActive && <Check className="w-3 h-3" />}
                </button>
                <span className="font-bold text-xs text-zinc-800 dark:text-white">{sem.name}</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    if (confirm(`Are you sure you want to clear all attendance logs and schedule records for ${sem.name}? This cannot be undone.`)) {
                      clearSemesterData(sem.id);
                    }
                  }}
                  className="px-2 py-1 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[10px] font-bold text-zinc-500 hover:text-amber-600 rounded-lg transition"
                  title="Clear all data for this semester"
                >
                  Clear Data
                </button>
                {semesters.length > 1 && (
                  <button
                    onClick={() => {
                      if (confirm(`Are you sure you want to delete ${sem.name}? This will remove all subjects, timetables, and logs associated with it.`)) {
                        deleteSemester(sem.id);
                      }
                    }}
                    className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-rose-500 rounded-lg transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Security Passcode & Biometric Setup */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 p-5 rounded-3xl shadow-sm space-y-4">
        <h3 className="font-extrabold text-zinc-800 dark:text-white text-sm">Security & Privacy Lock</h3>
        
        <div className="space-y-4">
          {/* PIN Lock Switch */}
          <div className="flex items-center justify-between">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 rounded-xl">
                <Lock className="w-4.5 h-4.5" />
              </div>
              <div>
                <span className="font-bold text-xs text-zinc-800 dark:text-white block">4-Digit PIN Lock</span>
                <span className="text-[10px] text-zinc-400 block mt-0.5">Require security PIN on app launching</span>
              </div>
            </div>
            <button
              onClick={handleTogglePasscode}
              className={`w-11 h-6 rounded-full transition-all relative ${
                settings.passcodeEnabled ? 'bg-indigo-600' : 'bg-zinc-200 dark:bg-zinc-800'
              }`}
            >
              <span className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all ${
                settings.passcodeEnabled ? 'left-6' : 'left-1'
              }`} />
            </button>
          </div>

          {/* Passcode Setup Box */}
          {passcodeSetup && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="p-4 bg-zinc-50 dark:bg-zinc-800/40 rounded-2xl border border-zinc-200/20 space-y-3"
            >
              <label className="block text-xs font-semibold text-zinc-500 uppercase">Enter 4-Digit Passcode</label>
              <div className="flex gap-2">
                <input
                  type="password"
                  maxLength={4}
                  pattern="[0-9]*"
                  inputMode="numeric"
                  placeholder="e.g. 1234"
                  value={passcodeVal}
                  onChange={e => setPasscodeVal(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-4 py-2.5 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-center text-lg font-bold font-mono tracking-widest text-zinc-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={handleSavePasscode}
                  disabled={passcodeVal.length !== 4}
                  className="px-4 bg-indigo-600 disabled:opacity-50 text-white font-semibold rounded-xl text-xs transition"
                >
                  Save PIN
                </button>
              </div>
            </motion.div>
          )}

          {/* Biometric Toggle Switch */}
          {settings.passcodeEnabled && (
            <div className="flex items-center justify-between border-t border-zinc-50 dark:border-zinc-800/80 pt-4">
              <div className="flex items-start gap-3">
                <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 rounded-xl">
                  <Fingerprint className="w-4.5 h-4.5" />
                </div>
                <div>
                  <span className="font-bold text-xs text-zinc-800 dark:text-white block">Biometric Simulation Lock</span>
                  <span className="text-[10px] text-zinc-400 block mt-0.5">Use simulated Fingerprint or Face ID scan</span>
                </div>
              </div>
              <button
                onClick={handleToggleBiometric}
                className={`w-11 h-6 rounded-full transition-all relative ${
                  settings.biometricEnabled ? 'bg-indigo-600' : 'bg-zinc-200 dark:bg-zinc-800'
                }`}
              >
                <span className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all ${
                  settings.biometricEnabled ? 'left-6' : 'left-1'
                }`} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Customizable Home Section & Reorderable Tabs */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 p-5 rounded-3xl shadow-sm space-y-4">
        <div>
          <h3 className="font-extrabold text-zinc-800 dark:text-white text-sm">Dashboard Ordering & Default Layout</h3>
          <p className="text-[10px] text-zinc-400 mt-0.5">Change which tab opens first, or reorder the tabs.</p>
        </div>

        {/* Set Default Tab */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-zinc-500 uppercase">Default Landing Tab</label>
          <select
            value={settings.defaultTab}
            onChange={e => updateSettings({ defaultTab: e.target.value })}
            className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-white text-xs font-semibold"
          >
            <option value="dashboard">Dashboard Overview</option>
            <option value="calendar">Monthly Calendar Logs</option>
            <option value="timetable">Weekly Timetable Planner</option>
            <option value="analytics">Interactive Analytics</option>
            <option value="settings">System Settings</option>
          </select>
        </div>

        {/* List of tabs for reordering */}
        <div className="space-y-2 pt-2 border-t border-zinc-50 dark:border-zinc-800/80">
          <label className="block text-xs font-semibold text-zinc-500 uppercase mb-2">Navigation Tab Arrangement</label>
          <div className="space-y-1.5">
            {settings.tabOrder.map((tab, idx) => (
              <div 
                key={tab} 
                className="p-2.5 px-4 bg-zinc-50 dark:bg-zinc-800/20 border border-zinc-100 dark:border-zinc-800 rounded-xl flex items-center justify-between gap-3 text-xs"
              >
                <span className="font-bold text-zinc-800 dark:text-zinc-200">{getTabLabel(tab)}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    disabled={idx === 0}
                    onClick={() => moveTab(idx, 'up')}
                    className="p-1.5 hover:bg-zinc-200 dark:hover:bg-zinc-800 disabled:opacity-20 text-zinc-500 rounded-lg transition"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    disabled={idx === settings.tabOrder.length - 1}
                    onClick={() => moveTab(idx, 'down')}
                    className="p-1.5 hover:bg-zinc-200 dark:hover:bg-zinc-800 disabled:opacity-20 text-zinc-500 rounded-lg transition"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Dangerous Reset Settings */}
      {activeSem && (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 p-5 rounded-3xl shadow-sm space-y-4">
          <h3 className="font-extrabold text-zinc-800 dark:text-white text-sm text-rose-500 flex items-center gap-1.5">
            <ShieldAlert className="w-4.5 h-4.5" />
            <span>Danger Zone</span>
          </h3>

          <div className="p-4 bg-rose-500/5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-3.5 border border-rose-500/10">
            <div className="space-y-0.5">
              <span className="font-bold text-xs text-rose-950 dark:text-rose-400 block">Clear Current Semester Data</span>
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400 block max-w-md">
                Deletes all calendar presence logs, daily schedules, and resets subject starting attendance counts back to 0. Subjects will remain intact but start fresh.
              </span>
            </div>
            <button
              onClick={() => {
                if (confirm('Are you absolutely sure? This will wipe your current attendance history clean!')) {
                  clearSemesterData(activeSem.id);
                }
              }}
              className="px-4 py-2.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded-xl shadow-sm transition shrink-0"
            >
              Reset Semester Logs
            </button>
          </div>
        </div>
      )}

      {/* Auth modal triggers */}
      <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />

      {/* Biometric Scanning Overlay Simulation */}
      <AnimatePresence>
        {scanBiometric && (
          <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-99 flex flex-col items-center justify-center">
            <motion.div
              animate={{ scale: [1, 1.15, 1] }}
              transition={{ repeat: Infinity, duration: 1.2 }}
              className="w-24 h-24 bg-indigo-500/10 border-2 border-indigo-500 rounded-full flex items-center justify-center text-indigo-400 mb-6"
            >
              <Fingerprint className="w-12 h-12" />
            </motion.div>
            <h3 className="text-white font-bold text-base">Registering Secure Biometrics</h3>
            <p className="text-indigo-300 text-xs mt-1 animate-pulse">Scanning finger...</p>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
