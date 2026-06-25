import React, { useState } from 'react';
import { useAttendance } from '../context/AttendanceContext';
import { ChevronLeft, ChevronRight, Check, X, Minus, HelpCircle, Calendar, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const CalendarView: React.FC = () => {
  const { semesters, subjects, logs, markAttendance } = useAttendance();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(
    new Date().toISOString().split('T')[0]
  );

  // Active Semester
  const activeSem = semesters.find(s => s.isActive);
  const activeSubjects = activeSem ? subjects.filter(s => s.semesterId === activeSem.id) : [];
  const activeLogs = activeSem ? logs.filter(l => l.semesterId === activeSem.id) : [];

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Month navigation
  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  // Days in month
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Format date key
  const formatDateKey = (day: number) => {
    const d = new Date(year, month, day);
    // Adjust timezone offsets
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // Get status class for a specific day
  const getDayStatusStyle = (dayDateStr: string) => {
    const dayLogs = activeLogs.filter(log => log.date === dayDateStr);
    if (dayLogs.length === 0) return 'border-transparent';
    
    const hasAbsent = dayLogs.some(log => log.status === 'absent');
    const hasPresent = dayLogs.some(log => log.status === 'present');
    
    if (hasAbsent) {
      return 'bg-rose-500/10 border-rose-500 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 font-bold border-2';
    }
    if (hasPresent) {
      return 'bg-emerald-500/10 border-emerald-500 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 font-bold border-2';
    }
    return 'bg-zinc-100 border-zinc-300 dark:bg-zinc-800 dark:border-zinc-700 font-bold border-2';
  };

  const handleMarkDayAttendance = (subjectId: string, status: 'present' | 'absent' | 'cancelled') => {
    if (!selectedDate) return;
    markAttendance(subjectId, selectedDate, status);
  };

  const selectedDayLogs = selectedDate 
    ? activeLogs.filter(log => log.date === selectedDate) 
    : [];

  // Monthly statistics
  const currentMonthLogs = activeLogs.filter(log => {
    const logDate = new Date(log.date);
    return logDate.getFullYear() === year && logDate.getMonth() === month;
  });

  const presentCount = currentMonthLogs.filter(l => l.status === 'present').length;
  const absentCount = currentMonthLogs.filter(l => l.status === 'absent').length;
  const offCount = currentMonthLogs.filter(l => l.status === 'cancelled').length;

  return (
    <div id="calendar-tab" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Calendar Grid Section */}
      <div className="lg:col-span-2 bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 p-5 rounded-3xl shadow-sm space-y-4">
        {/* Month Header */}
        <div className="flex items-center justify-between pb-2 border-b border-zinc-50 dark:border-zinc-800/80">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-500" />
            <h3 className="font-extrabold text-zinc-800 dark:text-white text-base">
              {monthNames[month]} {year}
            </h3>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={prevMonth}
              className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg text-zinc-500 transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentDate(new Date())}
              className="px-2.5 py-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/20 rounded-md transition"
            >
              Today
            </button>
            <button
              onClick={nextMonth}
              className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg text-zinc-500 transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Days of the week */}
        <div className="grid grid-cols-7 text-center text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
            <div key={day} className="py-2">{day}</div>
          ))}
        </div>

        {/* Month Grid */}
        <div className="grid grid-cols-7 gap-1.5">
          {/* Empty cells for starting offset */}
          {Array.from({ length: firstDayOfMonth }).map((_, i) => (
            <div key={`empty-${i}`} className="aspect-square" />
          ))}

          {/* Month day cells */}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const dayNum = i + 1;
            const dateStr = formatDateKey(dayNum);
            const isToday = new Date().toISOString().split('T')[0] === dateStr;
            const isSelected = selectedDate === dateStr;
            const statusStyle = getDayStatusStyle(dateStr);

            return (
              <button
                key={`day-${dayNum}`}
                onClick={() => setSelectedDate(dateStr)}
                className={`aspect-square rounded-xl flex flex-col items-center justify-center relative cursor-pointer text-xs font-semibold border transition-all ${statusStyle} ${
                  isSelected 
                    ? 'ring-2 ring-indigo-500 scale-105 border-transparent z-10' 
                    : isToday 
                    ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400' 
                    : 'text-zinc-700 dark:text-zinc-300 border-zinc-100 hover:border-zinc-200 dark:border-zinc-800'
                }`}
              >
                <span>{dayNum}</span>
                {isToday && (
                  <span className="absolute bottom-1 w-1 h-1 bg-indigo-500 rounded-full" />
                )}
              </button>
            );
          })}
        </div>

        {/* Monthly Quick Report */}
        <div className="border-t border-zinc-50 dark:border-zinc-800 pt-4 grid grid-cols-3 text-center text-xs">
          <div className="p-2.5 rounded-xl bg-emerald-500/5 text-emerald-600 dark:text-emerald-400">
            <span className="block font-black text-lg">{presentCount}</span>
            <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-400">Presents</span>
          </div>
          <div className="p-2.5 rounded-xl bg-rose-500/5 text-rose-600 dark:text-rose-400">
            <span className="block font-black text-lg">{absentCount}</span>
            <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-400">Absents</span>
          </div>
          <div className="p-2.5 rounded-xl bg-zinc-100/50 dark:bg-zinc-800/50 text-zinc-500">
            <span className="block font-black text-lg">{offCount}</span>
            <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-400">Cancelled</span>
          </div>
        </div>
      </div>

      {/* Daily Check-In Panel */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 p-5 rounded-3xl shadow-sm flex flex-col justify-between">
        <div className="space-y-4">
          <div className="pb-3 border-b border-zinc-50 dark:border-zinc-800/80">
            <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">Detail Planner</span>
            <h3 className="font-extrabold text-zinc-800 dark:text-white text-base mt-0.5">
              {selectedDate ? new Date(selectedDate).toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'short',
                day: 'numeric'
              }) : 'Select a Day'}
            </h3>
          </div>

          {!selectedDate ? (
            <div className="text-center py-10 text-zinc-400">
              <Calendar className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p className="text-xs">Tap any calendar square to log or view records for that date.</p>
            </div>
          ) : activeSubjects.length === 0 ? (
            <div className="text-center py-10 text-zinc-400">
              <p className="text-xs">Add subjects in the dashboard to enable calendar checks.</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
              {activeSubjects.map((sub) => {
                const subLog = selectedDayLogs.find(l => l.subjectId === sub.id);
                
                return (
                  <div 
                    key={sub.id} 
                    className="p-3 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-xs text-zinc-800 dark:text-white block truncate">
                        {sub.name}
                      </span>
                      <span className="text-[10px] text-zinc-400">
                        Status: {subLog ? (
                          <strong className={
                            subLog.status === 'present' ? 'text-emerald-500' :
                            subLog.status === 'absent' ? 'text-rose-500' : 'text-zinc-500'
                          }>
                            {subLog.status.toUpperCase()}
                          </strong>
                        ) : (
                          'Unmarked'
                        )}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => handleMarkDayAttendance(sub.id, 'present')}
                        className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs transition ${
                          subLog?.status === 'present'
                            ? 'bg-emerald-500 text-white shadow-sm'
                            : 'bg-white hover:bg-emerald-50 text-zinc-400 hover:text-emerald-500 dark:bg-zinc-800'
                        }`}
                        title="Mark Present"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleMarkDayAttendance(sub.id, 'absent')}
                        className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs transition ${
                          subLog?.status === 'absent'
                            ? 'bg-rose-500 text-white shadow-sm'
                            : 'bg-white hover:bg-rose-50 text-zinc-400 hover:text-rose-500 dark:bg-zinc-800'
                        }`}
                        title="Mark Absent"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleMarkDayAttendance(sub.id, 'cancelled')}
                        className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs transition ${
                          subLog?.status === 'cancelled'
                            ? 'bg-zinc-500 text-white shadow-sm'
                            : 'bg-white hover:bg-zinc-100 text-zinc-400 hover:text-zinc-600 dark:bg-zinc-800'
                        }`}
                        title="Mark Class Cancelled/Off"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {selectedDate && (
          <div className="pt-4 border-t border-zinc-50 dark:border-zinc-800/80 text-[10px] text-zinc-400 leading-relaxed">
            💡 Tapping <strong className="text-emerald-500">Present</strong> or <strong className="text-rose-500">Absent</strong> immediately saves the record to the cloud and updates your bunk indicators.
          </div>
        )}
      </div>
    </div>
  );
};
