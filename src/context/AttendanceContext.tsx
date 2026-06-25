import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { 
  Semester, 
  Subject, 
  AttendanceLog, 
  TimetableSlot, 
  UserSettings, 
  AppNotification 
} from '../types';
import { generateMockData, calculateSubjectStats } from '../utils/attendance';
import { auth } from '../lib/firebase';
import { 
  googleSignIn, 
  googleSignOut, 
  getCachedAccessToken, 
  setCachedAccessToken 
} from '../lib/firebase';
import { 
  findOrCreateDriveFile, 
  readDriveFile, 
  writeDriveFile 
} from '../lib/googleDrive';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';

interface AttendanceContextType {
  semesters: Semester[];
  subjects: Subject[];
  logs: AttendanceLog[];
  timetable: TimetableSlot[];
  settings: UserSettings;
  notifications: AppNotification[];
  currentUser: FirebaseUser | null;
  loading: boolean;
  syncing: boolean;
  isLocked: boolean;
  isOnline: boolean;
  pendingSync: boolean;
  
  // Auth actions
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  triggerSync: () => Promise<void>;
  unlockApp: (passcode: string) => boolean;
  lockApp: () => void;
  simulateBiometricUnlock: () => boolean;
  
  // Semester actions
  addSemester: (name: string) => void;
  selectSemester: (id: string) => void;
  deleteSemester: (id: string) => void;
  clearSemesterData: (id: string) => void;
  
  // Subject actions
  addSubject: (name: string, minRequired: number, initialAttended: number, initialTotal: number) => void;
  editSubject: (id: string, name: string, minRequired: number, initialAttended: number, initialTotal: number) => void;
  deleteSubject: (id: string) => void;
  
  // Log actions
  markAttendance: (subjectId: string, date: string, status: 'present' | 'absent' | 'cancelled', notes?: string) => void;
  deleteLog: (logId: string) => void;
  
  // Timetable actions
  addTimetableSlot: (dayOfWeek: number, startTime: string, endTime: string, subjectId: string) => void;
  deleteTimetableSlot: (id: string) => void;
  
  // Settings actions
  updateSettings: (newSettings: Partial<UserSettings>) => void;
  
  // Notification actions
  markNotificationAsRead: (id: string) => void;
  clearAllNotifications: () => void;
}

const AttendanceContext = createContext<AttendanceContextType | undefined>(undefined);

const DEFAULT_SETTINGS: UserSettings = {
  theme: 'light',
  defaultTab: 'dashboard',
  tabOrder: ['dashboard', 'calendar', 'timetable', 'analytics', 'settings'],
  passcodeEnabled: false,
  passcode: '',
  biometricEnabled: false,
  biometricRegistered: false,
};

export const AttendanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [logs, setLogs] = useState<AttendanceLog[]>([]);
  const [timetable, setTimetable] = useState<TimetableSlot[]>([]);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [isLocked, setIsLocked] = useState(false);

  // Connection and offline protocol states
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [pendingSync, setPendingSync] = useState<boolean>(() => {
    return localStorage.getItem('att_pending_sync') === 'true';
  });
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number>(() => {
    return Number(localStorage.getItem('att_last_updated') || '0');
  });
  const [driveFileId, setDriveFileId] = useState<string | null>(() => {
    return localStorage.getItem('att_drive_file_id');
  });

  // Load initial data from localStorage
  useEffect(() => {
    const localSemesters = localStorage.getItem('att_semesters');
    const localSubjects = localStorage.getItem('att_subjects');
    const localLogs = localStorage.getItem('att_logs');
    const localTimetable = localStorage.getItem('att_timetable');
    const localSettings = localStorage.getItem('att_settings');
    const localNotifications = localStorage.getItem('att_notifications');

    if (localSemesters && localSubjects) {
      setSemesters(JSON.parse(localSemesters));
      setSubjects(JSON.parse(localSubjects));
      setLogs(localLogs ? JSON.parse(localLogs) : []);
      setTimetable(localTimetable ? JSON.parse(localTimetable) : []);
      setSettings(localSettings ? { ...DEFAULT_SETTINGS, ...JSON.parse(localSettings) } : DEFAULT_SETTINGS);
      setNotifications(localNotifications ? JSON.parse(localNotifications) : []);
    } else {
      // First-time setup: load mock data
      const mock = generateMockData();
      setSemesters(mock.semesters);
      setSubjects(mock.subjects);
      setLogs(mock.logs);
      setTimetable(mock.timetable);
      setSettings(DEFAULT_SETTINGS);
      
      localStorage.setItem('att_semesters', JSON.stringify(mock.semesters));
      localStorage.setItem('att_subjects', JSON.stringify(mock.subjects));
      localStorage.setItem('att_logs', JSON.stringify(mock.logs));
      localStorage.setItem('att_timetable', JSON.stringify(mock.timetable));
      localStorage.setItem('att_settings', JSON.stringify(DEFAULT_SETTINGS));
    }
    
    setLoading(false);
  }, []);

  // Sync settings theme to document HTML class
  useEffect(() => {
    if (settings.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [settings.theme]);

  // Lock the app on initial load if passcode is enabled
  useEffect(() => {
    if (!loading && settings.passcodeEnabled && settings.passcode) {
      setIsLocked(true);
    }
  }, [loading, settings.passcodeEnabled, settings.passcode]);

  // Helper to save to local storage
  const saveToLocal = (key: string, data: any) => {
    localStorage.setItem(key, JSON.stringify(data));
  };

  // Listen to Auth State changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        // If Google sign-in was used, but we refreshed, the in-memory token is gone.
        // We will preserve the logged-in user state. The user can click "Reconnect Google Drive" or "Sync"
        // to re-establish the OAuth access token if needed, but we check if we have one.
        if (getCachedAccessToken()) {
          triggerDriveSync();
        }
      } else {
        setDriveFileId(null);
        localStorage.removeItem('att_drive_file_id');
      }
    });
    return () => unsubscribe();
  }, []);

  // Monitor network connectivity changes
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      // Attempt automatic background synchronization once back online
      triggerDriveSync();
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [currentUser, driveFileId, pendingSync]);

  // Unified Google Drive synchronization protocol
  const triggerDriveSync = async () => {
    const token = getCachedAccessToken();
    if (!currentUser || !token) {
      console.log('Sync deferred: No active Google Drive authentication session.');
      return;
    }

    if (!navigator.onLine) {
      console.log('Sync deferred: Device is offline.');
      return;
    }

    setSyncing(true);
    try {
      let fileId = driveFileId;
      if (!fileId) {
        fileId = await findOrCreateDriveFile(token);
        setDriveFileId(fileId);
        localStorage.setItem('att_drive_file_id', fileId);
      }

      // Read remote data from Google Drive
      const driveData = await readDriveFile(token, fileId);

      const localSem = JSON.parse(localStorage.getItem('att_semesters') || '[]');
      const localSub = JSON.parse(localStorage.getItem('att_subjects') || '[]');
      const localLog = JSON.parse(localStorage.getItem('att_logs') || '[]');
      const localTT = JSON.parse(localStorage.getItem('att_timetable') || '[]');
      const localSet = JSON.parse(localStorage.getItem('att_settings') || '{}');

      const localTime = Number(localStorage.getItem('att_last_updated') || '0');

      if (driveData) {
        const driveTime = driveData.updatedAt || 0;

        if (driveTime > localTime) {
          // Cloud data is newer, import it
          console.log('Google Drive contains newer data. Merging with local storage.');
          if (driveData.semesters) setSemesters(driveData.semesters);
          if (driveData.subjects) setSubjects(driveData.subjects);
          if (driveData.logs) setLogs(driveData.logs);
          if (driveData.timetable) setTimetable(driveData.timetable);
          if (driveData.settings) {
            setSettings(prev => ({ ...prev, ...driveData.settings }));
          }

          saveToLocal('att_semesters', driveData.semesters || []);
          saveToLocal('att_subjects', driveData.subjects || []);
          saveToLocal('att_logs', driveData.logs || []);
          saveToLocal('att_timetable', driveData.timetable || []);
          if (driveData.settings) {
            saveToLocal('att_settings', { ...settings, ...driveData.settings });
          }

          setLastUpdatedAt(driveTime);
          localStorage.setItem('att_last_updated', String(driveTime));
        } else if (localTime > driveTime || pendingSync) {
          // Local data is newer or has pending offline sync, upload it to Drive
          console.log('Local storage contains newer data/offline mutations. Uploading to Google Drive.');
          const localDataToUpload = {
            semesters: localSem,
            subjects: localSub,
            logs: localLog,
            timetable: localTT,
            settings: localSet
          };
          await writeDriveFile(token, fileId, localDataToUpload);
        } else {
          console.log('Local storage and Google Drive are already synchronized.');
        }
      } else {
        // No file content found in Drive, initialize it with local data
        console.log('Initializing Google Drive with existing local data.');
        const localDataToUpload = {
          semesters: localSem,
          subjects: localSub,
          logs: localLog,
          timetable: localTT,
          settings: localSet
        };
        await writeDriveFile(token, fileId, localDataToUpload);
      }

      setPendingSync(false);
      localStorage.setItem('att_pending_sync', 'false');
    } catch (err) {
      console.error('Failed to sync to Google Drive:', err);
      // Ensure we retain offline pending sync status on failure
      setPendingSync(true);
      localStorage.setItem('att_pending_sync', 'true');
    } finally {
      setSyncing(false);
    }
  };

  // Periodic low-attendance check to generate local notifications
  useEffect(() => {
    if (loading || subjects.length === 0) return;
    
    const activeSem = semesters.find(s => s.isActive);
    if (!activeSem) return;

    const activeSubjects = subjects.filter(s => s.semesterId === activeSem.id);
    const activeLogs = logs.filter(l => l.semesterId === activeSem.id);

    const lowAttendanceAlerts: AppNotification[] = [];

    activeSubjects.forEach(sub => {
      const stats = calculateSubjectStats(sub, activeLogs);
      if (stats.total > 0 && stats.percentage < stats.minRequired) {
        // Attendance dropped! Check if notification already exists
        const exists = notifications.some(
          n => n.type === 'warning' && n.message.includes(sub.name)
        );
        if (!exists) {
          lowAttendanceAlerts.push({
            id: `alert-low-${sub.id}-${Date.now()}`,
            title: 'Low Attendance Alert ⚠️',
            message: `Your attendance in "${sub.name}" is ${stats.percentage.toFixed(1)}%, which is below the required ${sub.minRequired}%. You need to attend ${stats.classesToAttend} consecutive classes!`,
            type: 'warning',
            date: Date.now(),
            read: false,
          });
        }
      }
    });

    if (lowAttendanceAlerts.length > 0) {
      const updated = [...lowAttendanceAlerts, ...notifications].slice(0, 50); // cap at 50
      setNotifications(updated);
      saveToLocal('att_notifications', updated);
    }
  }, [loading, semesters, subjects, logs]);

  // Sync state to cloud helper
  const syncToCloudIfLoggedIn = useCallback(async (
    updatedSemesters = semesters,
    updatedSubjects = subjects,
    updatedLogs = logs,
    updatedTimetable = timetable,
    updatedSettings = settings
  ) => {
    const now = Date.now();
    setLastUpdatedAt(now);
    localStorage.setItem('att_last_updated', String(now));

    const token = getCachedAccessToken();
    if (currentUser && token && navigator.onLine) {
      setSyncing(true);
      try {
        let fileId = driveFileId;
        if (!fileId) {
          fileId = await findOrCreateDriveFile(token);
          setDriveFileId(fileId);
          localStorage.setItem('att_drive_file_id', fileId);
        }

        const dataToUpload = {
          semesters: updatedSemesters,
          subjects: updatedSubjects,
          logs: updatedLogs,
          timetable: updatedTimetable,
          settings: updatedSettings
        };

        await writeDriveFile(token, fileId, dataToUpload);
        
        setPendingSync(false);
        localStorage.setItem('att_pending_sync', 'false');
      } catch (err) {
        console.error('Google Drive synchronization failed. Queued for offline sync:', err);
        setPendingSync(true);
        localStorage.setItem('att_pending_sync', 'true');
      } finally {
        setSyncing(false);
      }
    } else {
      // If offline or disconnected, queue for sync
      if (currentUser) {
        setPendingSync(true);
        localStorage.setItem('att_pending_sync', 'true');
      }
    }
  }, [currentUser, driveFileId, semesters, subjects, logs, timetable, settings]);

  // Auth Operations
  const signInWithGoogle = async () => {
    setSyncing(true);
    try {
      const result = await googleSignIn();
      if (result) {
        setCurrentUser(result.user);
        setPendingSync(true);
        
        // Locate or create the drive file
        const fileId = await findOrCreateDriveFile(result.accessToken);
        setDriveFileId(fileId);
        localStorage.setItem('att_drive_file_id', fileId);

        // Run full sync to either pull remote or push local
        setTimeout(() => {
          triggerDriveSync();
        }, 150);
      }
    } catch (err) {
      console.error('Sign-in with Google failed:', err);
      throw err;
    } finally {
      setSyncing(false);
    }
  };

  const signOutUser = async () => {
    await googleSignOut();
    setCurrentUser(null);
    setDriveFileId(null);
    setPendingSync(false);
    localStorage.removeItem('att_drive_file_id');
    localStorage.removeItem('att_pending_sync');
  };

  const triggerSync = async () => {
    if (!currentUser) return;
    await triggerDriveSync();
  };

  const unlockApp = (passcode: string): boolean => {
    if (settings.passcodeEnabled && settings.passcode === passcode) {
      setIsLocked(false);
      return true;
    }
    return false;
  };

  const lockApp = () => {
    if (settings.passcodeEnabled) {
      setIsLocked(true);
    }
  };

  const simulateBiometricUnlock = (): boolean => {
    if (settings.biometricEnabled && settings.biometricRegistered) {
      setIsLocked(false);
      return true;
    }
    return false;
  };

  // Semester Operations
  const addSemester = (name: string) => {
    const newSem: Semester = {
      id: `sem-${Date.now()}`,
      name,
      isActive: semesters.length === 0, // active if it is the first one
      createdAt: Date.now()
    };
    const updated = [...semesters, newSem];
    setSemesters(updated);
    saveToLocal('att_semesters', updated);
    syncToCloudIfLoggedIn(updated);
  };

  const selectSemester = (id: string) => {
    const updated = semesters.map(sem => ({
      ...sem,
      isActive: sem.id === id
    }));
    setSemesters(updated);
    saveToLocal('att_semesters', updated);
    syncToCloudIfLoggedIn(updated);
  };

  const deleteSemester = (id: string) => {
    const updatedSem = semesters.filter(sem => sem.id !== id);
    // If we deleted the active one, mark another as active if any
    if (semesters.find(sem => sem.id === id)?.isActive && updatedSem.length > 0) {
      updatedSem[0].isActive = true;
    }
    const updatedSub = subjects.filter(sub => sub.semesterId !== id);
    const updatedLogs = logs.filter(log => log.semesterId !== id);
    const updatedTT = timetable.filter(tt => tt.semesterId !== id);

    setSemesters(updatedSem);
    setSubjects(updatedSub);
    setLogs(updatedLogs);
    setTimetable(updatedTT);

    saveToLocal('att_semesters', updatedSem);
    saveToLocal('att_subjects', updatedSub);
    saveToLocal('att_logs', updatedLogs);
    saveToLocal('att_timetable', updatedTT);

    syncToCloudIfLoggedIn(updatedSem, updatedSub, updatedLogs, updatedTT);
  };

  const clearSemesterData = (id: string) => {
    // Clear logs and timetable slots for this semester, reset subjects' starting attendance to 0
    const updatedSub = subjects.map(sub => {
      if (sub.semesterId === id) {
        return { ...sub, initialAttended: 0, initialTotal: 0 };
      }
      return sub;
    });
    const updatedLogs = logs.filter(log => log.semesterId !== id);
    const updatedTT = timetable.filter(tt => tt.semesterId !== id);

    setSubjects(updatedSub);
    setLogs(updatedLogs);
    setTimetable(updatedTT);

    saveToLocal('att_subjects', updatedSub);
    saveToLocal('att_logs', updatedLogs);
    saveToLocal('att_timetable', updatedTT);

    syncToCloudIfLoggedIn(semesters, updatedSub, updatedLogs, updatedTT);

    // Create system notification
    const newNotif: AppNotification = {
      id: `clear-${Date.now()}`,
      title: 'Data Cleared 🧹',
      message: `Cleared all attendance logs and schedule details for this semester. Starting fresh!`,
      type: 'info',
      date: Date.now(),
      read: false,
    };
    const updatedNotifs = [newNotif, ...notifications];
    setNotifications(updatedNotifs);
    saveToLocal('att_notifications', updatedNotifs);
  };

  // Subject Operations
  const addSubject = (name: string, minRequired: number, initialAttended: number, initialTotal: number) => {
    const activeSem = semesters.find(s => s.isActive);
    if (!activeSem) return;

    const newSub: Subject = {
      id: `sub-${Date.now()}`,
      semesterId: activeSem.id,
      name,
      minRequired,
      initialAttended,
      initialTotal
    };

    const updated = [...subjects, newSub];
    setSubjects(updated);
    saveToLocal('att_subjects', updated);
    syncToCloudIfLoggedIn(undefined, updated);
  };

  const editSubject = (id: string, name: string, minRequired: number, initialAttended: number, initialTotal: number) => {
    const updated = subjects.map(sub => {
      if (sub.id === id) {
        return { ...sub, name, minRequired, initialAttended, initialTotal };
      }
      return sub;
    });
    setSubjects(updated);
    saveToLocal('att_subjects', updated);
    syncToCloudIfLoggedIn(undefined, updated);
  };

  const deleteSubject = (id: string) => {
    const updatedSub = subjects.filter(sub => sub.id !== id);
    const updatedLogs = logs.filter(log => log.subjectId !== id);
    const updatedTT = timetable.filter(tt => tt.subjectId !== id);

    setSubjects(updatedSub);
    setLogs(updatedLogs);
    setTimetable(updatedTT);

    saveToLocal('att_subjects', updatedSub);
    saveToLocal('att_logs', updatedLogs);
    saveToLocal('att_timetable', updatedTT);

    syncToCloudIfLoggedIn(undefined, updatedSub, updatedLogs, updatedTT);
  };

  // Log Operations
  const markAttendance = (
    subjectId: string, 
    date: string, 
    status: 'present' | 'absent' | 'cancelled',
    notes?: string
  ) => {
    const activeSem = semesters.find(s => s.isActive);
    if (!activeSem) return;

    // Check if a log already exists for this subject on this date
    const existingLogIndex = logs.findIndex(
      log => log.subjectId === subjectId && log.date === date
    );

    let updated: AttendanceLog[];
    if (existingLogIndex !== -1) {
      updated = [...logs];
      updated[existingLogIndex] = {
        ...updated[existingLogIndex],
        status,
        notes,
        createdAt: Date.now()
      };
    } else {
      const newLog: AttendanceLog = {
        id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        semesterId: activeSem.id,
        subjectId,
        date,
        status,
        notes,
        createdAt: Date.now()
      };
      updated = [newLog, ...logs];
    }

    setLogs(updated);
    saveToLocal('att_logs', updated);
    syncToCloudIfLoggedIn(undefined, undefined, updated);
  };

  const deleteLog = (logId: string) => {
    const updated = logs.filter(log => log.id !== logId);
    setLogs(updated);
    saveToLocal('att_logs', updated);
    syncToCloudIfLoggedIn(undefined, undefined, updated);
  };

  // Timetable Operations
  const addTimetableSlot = (dayOfWeek: number, startTime: string, endTime: string, subjectId: string) => {
    const activeSem = semesters.find(s => s.isActive);
    if (!activeSem) return;

    const newSlot: TimetableSlot = {
      id: `tt-${Date.now()}`,
      semesterId: activeSem.id,
      dayOfWeek,
      startTime,
      endTime,
      subjectId
    };

    const updated = [...timetable, newSlot];
    setTimetable(updated);
    saveToLocal('att_timetable', updated);
    syncToCloudIfLoggedIn(undefined, undefined, undefined, updated);
  };

  const deleteTimetableSlot = (id: string) => {
    const updated = timetable.filter(tt => tt.id !== id);
    setTimetable(updated);
    saveToLocal('att_timetable', updated);
    syncToCloudIfLoggedIn(undefined, undefined, undefined, updated);
  };

  // Settings Operations
  const updateSettings = (newSettings: Partial<UserSettings>) => {
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    saveToLocal('att_settings', updated);
    syncToCloudIfLoggedIn(undefined, undefined, undefined, undefined, updated);
  };

  // Notification Operations
  const markNotificationAsRead = (id: string) => {
    const updated = notifications.map(n => n.id === id ? { ...n, read: true } : n);
    setNotifications(updated);
    saveToLocal('att_notifications', updated);
  };

  const clearAllNotifications = () => {
    setNotifications([]);
    saveToLocal('att_notifications', []);
  };

  return (
    <AttendanceContext.Provider value={{
      semesters,
      subjects,
      logs,
      timetable,
      settings,
      notifications,
      currentUser,
      loading,
      syncing,
      isLocked,
      isOnline,
      pendingSync,
      
      signInWithGoogle,
      signOutUser,
      triggerSync,
      unlockApp,
      lockApp,
      simulateBiometricUnlock,
      
      addSemester,
      selectSemester,
      deleteSemester,
      clearSemesterData,
      
      addSubject,
      editSubject,
      deleteSubject,
      
      markAttendance,
      deleteLog,
      
      addTimetableSlot,
      deleteTimetableSlot,
      
      updateSettings,
      
      markNotificationAsRead,
      clearAllNotifications
    }}>
      {children}
    </AttendanceContext.Provider>
  );
};

export const useAttendance = () => {
  const context = useContext(AttendanceContext);
  if (!context) {
    throw new Error('useAttendance must be used within an AttendanceProvider');
  }
  return context;
};
