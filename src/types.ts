export interface Semester {
  id: string;
  name: string;
  isActive: boolean;
  createdAt: number;
}

export interface Subject {
  id: string;
  semesterId: string;
  name: string;
  minRequired: number; // e.g., 75 for 75%
  initialAttended: number; // For starting attendance (quick start)
  initialTotal: number; // For starting attendance
}

export type AttendanceStatus = 'present' | 'absent' | 'cancelled';

export interface AttendanceLog {
  id: string;
  semesterId: string;
  subjectId: string;
  date: string; // "YYYY-MM-DD"
  status: AttendanceStatus;
  notes?: string;
  createdAt: number;
}

export interface TimetableSlot {
  id: string;
  semesterId: string;
  dayOfWeek: number; // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  startTime: string; // "HH:MM"
  endTime: string; // "HH:MM"
  subjectId: string;
}

export interface UserSettings {
  theme: 'light' | 'dark';
  defaultTab: string;
  tabOrder: string[];
  passcodeEnabled: boolean;
  passcode: string;
  biometricEnabled: boolean;
  biometricRegistered: boolean;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success';
  date: number;
  read: boolean;
}
