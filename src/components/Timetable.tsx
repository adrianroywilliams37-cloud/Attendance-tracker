import React, { useState } from 'react';
import { useAttendance } from '../context/AttendanceContext';
import { Plus, Trash2, Calendar, Clock, BookOpen, Check, X, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const Timetable: React.FC = () => {
  const { 
    semesters, 
    subjects, 
    timetable, 
    addTimetableSlot, 
    deleteTimetableSlot,
    markAttendance,
    logs
  } = useAttendance();

  const [activeTab, setActiveTab] = useState<'planner' | 'edit'>('planner');
  const [selectedDay, setSelectedDay] = useState<number>(() => {
    return new Date().getDay();
  });

  // Modal form states
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [dayOfWeek, setDayOfWeek] = useState<number>(1);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [subjectId, setSubjectId] = useState('');

  // Active Semester
  const activeSem = semesters.find(s => s.isActive);
  const activeSubjects = activeSem ? subjects.filter(s => s.semesterId === activeSem.id) : [];
  const activeTimetable = activeSem ? timetable.filter(t => t.semesterId === activeSem.id) : [];

  const daysName = [
    'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
  ];

  // Group slots by day
  const getSlotsForDay = (day: number) => {
    return activeTimetable
      .filter(slot => slot.dayOfWeek === day)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  };

  const handleAddSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectId) return;
    addTimetableSlot(Number(dayOfWeek), startTime, endTime, subjectId);
    setIsAddOpen(false);
  };

  // Log attendance for a class on "Today"
  const handleLogClassAttendance = (subId: string, status: 'present' | 'absent') => {
    const todayStr = new Date().toISOString().split('T')[0];
    markAttendance(subId, todayStr, status);
  };

  const todayStr = new Date().toISOString().split('T')[0];
  const todayLogs = logs.filter(log => log.date === todayStr);

  return (
    <div id="timetable-tab" className="space-y-6">
      {/* Tab Selectors */}
      <div className="flex bg-zinc-100 dark:bg-zinc-800/80 p-1.5 rounded-2xl w-fit border border-zinc-200/20">
        <button
          onClick={() => setActiveTab('planner')}
          className={`px-4.5 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'planner'
              ? 'bg-white dark:bg-zinc-950 text-indigo-600 dark:text-indigo-400 shadow-sm'
              : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
          }`}
        >
          Daily Class Planner
        </button>
        <button
          onClick={() => setActiveTab('edit')}
          className={`px-4.5 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'edit'
              ? 'bg-white dark:bg-zinc-950 text-indigo-600 dark:text-indigo-400 shadow-sm'
              : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
          }`}
        >
          Manage Timetable
        </button>
      </div>

      {activeSubjects.length === 0 && (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 p-8 rounded-3xl text-center shadow-sm">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Please add subjects first in the dashboard to setup a schedule.</p>
        </div>
      )}

      {activeSubjects.length > 0 && (
        <>
          {activeTab === 'planner' && (
            <div className="space-y-5">
              {/* Day selection pill slider */}
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                {daysName.map((name, index) => {
                  const isCurrent = new Date().getDay() === index;
                  const isSelected = selectedDay === index;
                  return (
                    <button
                      key={name}
                      onClick={() => setSelectedDay(index)}
                      className={`px-4 py-2 rounded-full text-xs font-bold shrink-0 transition ${
                        isSelected
                          ? 'bg-indigo-600 text-white shadow-md'
                          : isCurrent
                          ? 'bg-indigo-50 border border-indigo-200 text-indigo-600 dark:bg-indigo-950/20 dark:border-indigo-900 dark:text-indigo-400'
                          : 'bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-200'
                      }`}
                    >
                      {name} {isCurrent && '•'}
                    </button>
                  );
                })}
              </div>

              {/* Day Planner Slots */}
              <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 p-5 rounded-3xl shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-50 dark:border-zinc-800/80 pb-3">
                  <h3 className="font-extrabold text-zinc-800 dark:text-white text-sm">
                    Schedule for {daysName[selectedDay]}
                  </h3>
                  <span className="text-[10px] font-bold text-zinc-400 uppercase">
                    {getSlotsForDay(selectedDay).length} Class slots
                  </span>
                </div>

                {getSlotsForDay(selectedDay).length === 0 ? (
                  <div className="text-center py-12 text-zinc-400">
                    <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    <p className="text-xs">No classes scheduled for this day.</p>
                    <button
                      onClick={() => {
                        setActiveTab('edit');
                        setDayOfWeek(selectedDay);
                        setIsAddOpen(true);
                      }}
                      className="mt-3 text-xs text-indigo-600 dark:text-indigo-400 font-bold hover:underline"
                    >
                      + Schedule a Class
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {getSlotsForDay(selectedDay).map((slot) => {
                      const subject = activeSubjects.find(s => s.id === slot.subjectId);
                      if (!subject) return null;

                      // Check if logged today (only relevant if selecting actual today)
                      const isActualToday = new Date().getDay() === selectedDay;
                      const dayLog = todayLogs.find(l => l.subjectId === slot.subjectId);

                      return (
                        <div 
                          key={slot.id} 
                          className="p-4 bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-100/50 dark:border-zinc-800 rounded-2xl flex items-center justify-between gap-4"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 rounded-xl shrink-0 mt-0.5">
                              <Clock className="w-4.5 h-4.5" />
                            </div>
                            <div className="min-w-0">
                              <span className="text-[10px] font-mono text-zinc-400 font-bold block">
                                {slot.startTime} - {slot.endTime}
                              </span>
                              <h4 className="font-bold text-zinc-800 dark:text-white text-xs truncate mt-0.5">
                                {subject.name}
                              </h4>
                            </div>
                          </div>

                          {/* Quick action logger for today */}
                          {isActualToday ? (
                            <div className="flex items-center gap-2 shrink-0">
                              {dayLog ? (
                                <span className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wide flex items-center gap-1 ${
                                  dayLog.status === 'present'
                                    ? 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/5 dark:text-emerald-400'
                                    : 'bg-rose-500/10 text-rose-600 dark:bg-rose-500/5 dark:text-rose-400'
                                }`}>
                                  {dayLog.status === 'present' ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                                  {dayLog.status} Today
                                </span>
                              ) : (
                                <>
                                  <button
                                    onClick={() => handleLogClassAttendance(subject.id, 'present')}
                                    className="px-2.5 py-1.5 bg-emerald-500 text-white rounded-lg text-[10px] font-bold shadow-sm hover:bg-emerald-400 transition cursor-pointer"
                                  >
                                    Present
                                  </button>
                                  <button
                                    onClick={() => handleLogClassAttendance(subject.id, 'absent')}
                                    className="px-2.5 py-1.5 bg-rose-500 text-white rounded-lg text-[10px] font-bold shadow-sm hover:bg-rose-400 transition cursor-pointer"
                                  >
                                    Absent
                                  </button>
                                </>
                              )}
                            </div>
                          ) : (
                            <span className="text-[10px] text-zinc-400 font-bold">Upcoming</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'edit' && (
            <div className="space-y-5">
              <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 p-5 rounded-3xl shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-zinc-50 dark:border-zinc-800/80">
                  <div>
                    <h3 className="font-extrabold text-zinc-800 dark:text-white text-sm">Timetable Grid</h3>
                    <p className="text-[10px] text-zinc-400 mt-0.5">Setup your recurring weekly schedules here.</p>
                  </div>
                  <button
                    onClick={() => {
                      setSubjectId(activeSubjects[0]?.id || '');
                      setIsAddOpen(true);
                    }}
                    className="flex items-center gap-1 px-3 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-500 transition shadow-sm cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Slot</span>
                  </button>
                </div>

                {/* List of slots grouped by day */}
                <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
                  {[1, 2, 3, 4, 5, 6, 0].map((dayNum) => {
                    const daySlots = getSlotsForDay(dayNum);
                    if (daySlots.length === 0) return null;

                    return (
                      <div key={`manage-day-${dayNum}`} className="space-y-1.5">
                        <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest pl-1">
                          {daysName[dayNum]}
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {daySlots.map((slot) => {
                            const sub = activeSubjects.find(s => s.id === slot.subjectId);
                            return (
                              <div 
                                key={slot.id}
                                className="p-3 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl flex items-center justify-between gap-3 text-xs"
                              >
                                <div className="min-w-0">
                                  <span className="font-semibold text-[10px] font-mono text-zinc-400">
                                    {slot.startTime} - {slot.endTime}
                                  </span>
                                  <span className="block font-bold text-zinc-800 dark:text-white truncate">
                                    {sub ? sub.name : 'Unknown Subject'}
                                  </span>
                                </div>
                                <button
                                  onClick={() => deleteTimetableSlot(slot.id)}
                                  className="p-1.5 text-zinc-400 hover:text-rose-500 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition shrink-0 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}

                  {activeTimetable.length === 0 && (
                    <div className="text-center py-10 text-zinc-400">
                      <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-30" />
                      <p className="text-xs">No recurring classes added yet. Click &quot;Add Slot&quot; to configure your schedule!</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Add Slot Modal */}
      <AnimatePresence>
        {isAddOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-zinc-900 rounded-2xl w-full max-w-md p-6 border border-zinc-100 dark:border-zinc-800 shadow-xl"
            >
              <h3 className="text-lg font-bold text-zinc-900 dark:text-white mb-4">Add Timetable Slot</h3>
              <form onSubmit={handleAddSlot} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 uppercase mb-1">Select Subject</label>
                  <select
                    required
                    value={subjectId}
                    onChange={e => setSubjectId(e.target.value)}
                    className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-white text-sm"
                  >
                    <option value="" disabled>Choose Subject...</option>
                    {activeSubjects.map(sub => (
                      <option key={sub.id} value={sub.id}>{sub.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-500 uppercase mb-1">Day of the Week</label>
                  <select
                    required
                    value={dayOfWeek}
                    onChange={e => setDayOfWeek(Number(e.target.value))}
                    className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-white text-sm"
                  >
                    <option value={1}>Monday</option>
                    <option value={2}>Tuesday</option>
                    <option value={3}>Wednesday</option>
                    <option value={4}>Thursday</option>
                    <option value={5}>Friday</option>
                    <option value={6}>Saturday</option>
                    <option value={0}>Sunday</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-500 uppercase mb-1">Start Time</label>
                    <input
                      type="time"
                      required
                      value={startTime}
                      onChange={e => setStartTime(e.target.value)}
                      className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-white text-sm font-mono text-center"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-500 uppercase mb-1">End Time</label>
                    <input
                      type="time"
                      required
                      value={endTime}
                      onChange={e => setEndTime(e.target.value)}
                      className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-white text-sm font-mono text-center"
                    />
                  </div>
                </div>

                <div className="flex gap-2 justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setIsAddOpen(false)}
                    className="px-4 py-2 text-zinc-500 text-sm font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-xl transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl transition shadow-sm cursor-pointer"
                  >
                    Add Slot
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
