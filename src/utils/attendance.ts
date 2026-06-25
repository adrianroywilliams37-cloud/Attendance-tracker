import { Subject, AttendanceLog, Semester, TimetableSlot } from '../types';

export interface SubjectStats {
  subjectId: string;
  name: string;
  attended: number;
  total: number;
  percentage: number;
  minRequired: number;
  bunked: number;
  status: 'safe' | 'warning' | 'danger';
  classesCanBunk: number; // If safe
  classesToAttend: number; // If below minRequired
}

export function calculateSubjectStats(
  subject: Subject,
  logs: AttendanceLog[]
): SubjectStats {
  const subjectLogs = logs.filter(log => log.subjectId === subject.id);
  
  const presentLogsCount = subjectLogs.filter(log => log.status === 'present').length;
  const absentLogsCount = subjectLogs.filter(log => log.status === 'absent').length;
  
  const attended = subject.initialAttended + presentLogsCount;
  const total = subject.initialTotal + presentLogsCount + absentLogsCount;
  const percentage = total === 0 ? 100 : (attended / total) * 100;
  const bunked = subject.initialTotal - subject.initialAttended + absentLogsCount;
  
  const minRequired = subject.minRequired;
  const R = minRequired / 100;
  
  let status: 'safe' | 'warning' | 'danger' = 'safe';
  let classesCanBunk = 0;
  let classesToAttend = 0;
  
  if (percentage >= minRequired) {
    if (percentage === minRequired) {
      classesCanBunk = 0;
    } else {
      // How many more classes can be bunked
      // A / (T + x) >= R  => x <= A / R - T
      classesCanBunk = Math.floor(attended / R - total);
      if (classesCanBunk < 0) classesCanBunk = 0;
    }
    
    // Status warning if close to threshold
    status = percentage - minRequired < 5 ? 'warning' : 'safe';
  } else {
    status = 'danger';
    // How many consecutive classes to attend
    // (A + y) / (T + y) >= R => y >= (R * T - A) / (1 - R)
    if (R < 1) {
      classesToAttend = Math.ceil((R * total - attended) / (1 - R));
      if (classesToAttend < 0) classesToAttend = 0;
    } else {
      // If 100% is required, and they missed 1, they can never reach 100% theoretically
      // but they can attend next classes to get close. Let's just say they must attend.
      classesToAttend = total - attended; 
    }
  }
  
  return {
    subjectId: subject.id,
    name: subject.name,
    attended,
    total,
    percentage,
    minRequired,
    bunked,
    status,
    classesCanBunk,
    classesToAttend
  };
}

export function calculateOverallStats(subjects: Subject[], logs: AttendanceLog[]) {
  let totalAttended = 0;
  let totalClasses = 0;
  
  const subjectStats = subjects.map(sub => {
    const stats = calculateSubjectStats(sub, logs);
    totalAttended += stats.attended;
    totalClasses += stats.total;
    return stats;
  });
  
  const overallPercentage = totalClasses === 0 ? 100 : (totalAttended / totalClasses) * 100;
  
  // Calculate default warning threshold (average of subject minRequired)
  const averageRequired = subjects.length === 0 
    ? 75 
    : subjects.reduce((sum, sub) => sum + sub.minRequired, 0) / subjects.length;
    
  return {
    attended: totalAttended,
    total: totalClasses,
    percentage: overallPercentage,
    required: averageRequired,
    subjectStats
  };
}

// Generate some clean mock data for a beautiful visual start
export function generateMockData() {
  const semesters: Semester[] = [
    { id: 'sem-5', name: 'Semester 5 (Current)', isActive: true, createdAt: Date.now() },
    { id: 'sem-4', name: 'Semester 4', isActive: false, createdAt: Date.now() - 1000 * 60 * 60 * 24 * 120 }
  ];
  
  const subjects: Subject[] = [
    { id: 'sub-db', semesterId: 'sem-5', name: 'Database Management Systems', minRequired: 75, initialAttended: 12, initialTotal: 15 },
    { id: 'sub-cn', semesterId: 'sem-5', name: 'Computer Networks', minRequired: 75, initialAttended: 14, initialTotal: 16 },
    { id: 'sub-se', semesterId: 'sem-5', name: 'Software Engineering', minRequired: 75, initialAttended: 9, initialTotal: 14 }, // low attendance!
    { id: 'sub-os', semesterId: 'sem-5', name: 'Operating Systems', minRequired: 80, initialAttended: 18, initialTotal: 20 },
    { id: 'sub-math', semesterId: 'sem-5', name: 'Discrete Mathematics', minRequired: 75, initialAttended: 15, initialTotal: 15 }
  ];
  
  const today = new Date();
  const formatOffsetDate = (daysAgo: number) => {
    const d = new Date();
    d.setDate(today.getDate() - daysAgo);
    return d.toISOString().split('T')[0];
  };
  
  // Some logs over the past week
  const logs: AttendanceLog[] = [
    { id: 'log-1', semesterId: 'sem-5', subjectId: 'sub-db', date: formatOffsetDate(1), status: 'present', createdAt: Date.now() },
    { id: 'log-2', semesterId: 'sem-5', subjectId: 'sub-cn', date: formatOffsetDate(1), status: 'present', createdAt: Date.now() },
    { id: 'log-3', semesterId: 'sem-5', subjectId: 'sub-se', date: formatOffsetDate(1), status: 'absent', createdAt: Date.now() },
    { id: 'log-4', semesterId: 'sem-5', subjectId: 'sub-os', date: formatOffsetDate(2), status: 'present', createdAt: Date.now() },
    { id: 'log-5', semesterId: 'sem-5', subjectId: 'sub-math', date: formatOffsetDate(2), status: 'present', createdAt: Date.now() },
    { id: 'log-6', semesterId: 'sem-5', subjectId: 'sub-db', date: formatOffsetDate(3), status: 'present', createdAt: Date.now() },
    { id: 'log-7', semesterId: 'sem-5', subjectId: 'sub-cn', date: formatOffsetDate(3), status: 'cancelled', createdAt: Date.now() },
    { id: 'log-8', semesterId: 'sem-5', subjectId: 'sub-se', date: formatOffsetDate(4), status: 'absent', createdAt: Date.now() },
    { id: 'log-9', semesterId: 'sem-5', subjectId: 'sub-os', date: formatOffsetDate(4), status: 'present', createdAt: Date.now() }
  ];
  
  const timetable: TimetableSlot[] = [
    // Monday
    { id: 'tt-1', semesterId: 'sem-5', dayOfWeek: 1, startTime: '09:00', endTime: '10:00', subjectId: 'sub-math' },
    { id: 'tt-2', semesterId: 'sem-5', dayOfWeek: 1, startTime: '10:15', endTime: '11:15', subjectId: 'sub-cn' },
    { id: 'tt-3', semesterId: 'sem-5', dayOfWeek: 1, startTime: '11:30', endTime: '12:30', subjectId: 'sub-se' },
    { id: 'tt-4', semesterId: 'sem-5', dayOfWeek: 1, startTime: '14:00', endTime: '15:00', subjectId: 'sub-db' },
    
    // Tuesday
    { id: 'tt-5', semesterId: 'sem-5', dayOfWeek: 2, startTime: '09:00', endTime: '10:00', subjectId: 'sub-os' },
    { id: 'tt-6', semesterId: 'sem-5', dayOfWeek: 2, startTime: '10:15', endTime: '11:15', subjectId: 'sub-cn' },
    { id: 'tt-7', semesterId: 'sem-5', dayOfWeek: 2, startTime: '11:30', endTime: '12:30', subjectId: 'sub-db' },
    
    // Wednesday
    { id: 'tt-8', semesterId: 'sem-5', dayOfWeek: 3, startTime: '09:00', endTime: '10:00', subjectId: 'sub-math' },
    { id: 'tt-9', semesterId: 'sem-5', dayOfWeek: 3, startTime: '10:15', endTime: '11:15', subjectId: 'sub-se' },
    { id: 'tt-10', semesterId: 'sem-5', dayOfWeek: 3, startTime: '14:00', endTime: '15:00', subjectId: 'sub-os' },
    
    // Thursday
    { id: 'tt-11', semesterId: 'sem-5', dayOfWeek: 4, startTime: '09:00', endTime: '10:00', subjectId: 'sub-cn' },
    { id: 'tt-12', semesterId: 'sem-5', dayOfWeek: 4, startTime: '10:15', endTime: '11:15', subjectId: 'sub-os' },
    { id: 'tt-13', semesterId: 'sem-5', dayOfWeek: 4, startTime: '11:30', endTime: '12:30', subjectId: 'sub-db' },
    
    // Friday
    { id: 'tt-14', semesterId: 'sem-5', dayOfWeek: 5, startTime: '09:00', endTime: '10:00', subjectId: 'sub-math' },
    { id: 'tt-15', semesterId: 'sem-5', dayOfWeek: 5, startTime: '10:15', endTime: '11:15', subjectId: 'sub-se' },
    { id: 'tt-16', semesterId: 'sem-5', dayOfWeek: 5, startTime: '11:30', endTime: '12:30', subjectId: 'sub-cn' }
  ];
  
  return { semesters, subjects, logs, timetable };
}
