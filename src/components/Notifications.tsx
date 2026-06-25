import React from 'react';
import { useAttendance } from '../context/AttendanceContext';
import { Bell, BellOff, Check, Trash2, ShieldAlert, Info, AlertTriangle } from 'lucide-react';
import { motion } from 'motion/react';

interface NotificationsProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Notifications: React.FC<NotificationsProps> = ({ isOpen, onClose }) => {
  const { notifications, markNotificationAsRead, clearAllNotifications } = useAttendance();

  if (!isOpen) return null;

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div id="notifications-panel" className="fixed inset-0 z-50 overflow-hidden flex justify-end">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/40 backdrop-blur-xs transition"
        onClick={onClose}
      />

      {/* Drawer */}
      <motion.div 
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 24, stiffness: 220 }}
        className="relative w-full max-w-sm h-full bg-white dark:bg-zinc-950 shadow-2xl border-l border-zinc-100 dark:border-zinc-800/60 flex flex-col justify-between"
      >
        <div>
          {/* Header */}
          <div className="p-5 border-b border-zinc-50 dark:border-zinc-800/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="relative">
                <Bell className="w-5 h-5 text-indigo-500" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-rose-500 rounded-full border-2 border-white dark:border-zinc-950" />
                )}
              </div>
              <h3 className="font-extrabold text-zinc-800 dark:text-white text-base">Notification Center</h3>
            </div>
            
            <div className="flex items-center gap-2">
              {notifications.length > 0 && (
                <button
                  onClick={clearAllNotifications}
                  className="p-1.5 text-zinc-400 hover:text-rose-500 rounded-lg transition"
                  title="Clear all"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={onClose}
                className="text-xs font-bold text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
              >
                Close
              </button>
            </div>
          </div>

          {/* List */}
          <div className="p-4 space-y-3 overflow-y-auto max-h-[calc(100vh-140px)] scrollbar-none">
            {notifications.length === 0 ? (
              <div className="text-center py-20 text-zinc-400">
                <BellOff className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p className="text-xs">Your log history is clear!</p>
                <p className="text-[10px] text-zinc-400 mt-1">If a subject falls below your target, you will see alerts here.</p>
              </div>
            ) : (
              notifications.map((notif) => {
                const iconColor = 
                  notif.type === 'warning' ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400' :
                  notif.type === 'success' ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' :
                  'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400';

                return (
                  <div 
                    key={notif.id}
                    className={`p-4 rounded-2xl border transition relative ${
                      notif.read 
                        ? 'bg-zinc-50/50 dark:bg-zinc-900/40 border-zinc-100 dark:border-zinc-800/40 opacity-70' 
                        : 'bg-white dark:bg-zinc-900 border-zinc-150 dark:border-zinc-800 shadow-xs'
                    }`}
                  >
                    <div className="flex gap-3">
                      <div className={`p-2 rounded-xl shrink-0 h-fit ${iconColor}`}>
                        {notif.type === 'warning' ? (
                          <AlertTriangle className="w-4.5 h-4.5" />
                        ) : notif.type === 'success' ? (
                          <Check className="w-4.5 h-4.5" />
                        ) : (
                          <Info className="w-4.5 h-4.5" />
                        )}
                      </div>
                      <div className="min-w-0 pr-4 space-y-1">
                        <h4 className="font-bold text-xs text-zinc-800 dark:text-white leading-tight">
                          {notif.title}
                        </h4>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                          {notif.message}
                        </p>
                        <span className="text-[9px] text-zinc-400 block font-semibold font-mono">
                          {new Date(notif.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>

                    {!notif.read && (
                      <button
                        onClick={() => markNotificationAsRead(notif.id)}
                        className="absolute top-4 right-4 p-1 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 rounded-md transition"
                        title="Mark as read"
                      >
                        <Check className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-zinc-50 dark:border-zinc-800/80 text-[10px] text-zinc-400 leading-normal text-center">
          In-app alerts are updated automatically as you log attendance or modify thresholds.
        </div>
      </motion.div>
    </div>
  );
};
