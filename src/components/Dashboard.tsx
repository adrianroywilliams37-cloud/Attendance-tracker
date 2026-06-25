import React, { useState } from 'react';
import { useAttendance } from '../context/AttendanceContext';
import { calculateOverallStats, calculateSubjectStats } from '../utils/attendance';
import { 
  Plus, 
  Trash2, 
  Edit3, 
  AlertTriangle, 
  TrendingUp, 
  Check, 
  X, 
  Minus, 
  Sparkles,
  Info,
  CalendarDays
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const Dashboard: React.FC = () => {
  const { 
    semesters, 
    subjects, 
    logs, 
    addSubject, 
    editSubject, 
    deleteSubject, 
    markAttendance,
    clearSemesterData,
    addSemester,
    selectSemester
  } = useAttendance();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingSubId, setEditingSubId] = useState('');
  const [newSemName, setNewSemName] = useState('');
  
  // Form States
  const [name, setName] = useState('');
  const [minRequired, setMinRequired] = useState(75);
  const [initialAttended, setInitialAttended] = useState(0);
  const [initialTotal, setInitialTotal] = useState(0);

  // Active Semester
  const activeSem = semesters.find(s => s.isActive);
  const activeSubjects = activeSem ? subjects.filter(s => s.semesterId === activeSem.id) : [];
  const activeLogs = activeSem ? logs.filter(l => l.semesterId === activeSem.id) : [];

  const overall = calculateOverallStats(activeSubjects, activeLogs);

  // Handle Quick Marking
  const handleQuickMark = (subjectId: string, status: 'present' | 'absent' | 'cancelled') => {
    const todayStr = new Date().toISOString().split('T')[0];
    markAttendance(subjectId, todayStr, status);
  };

  const openAddModal = () => {
    setName('');
    setMinRequired(75);
    setInitialAttended(0);
    setInitialTotal(0);
    setIsAddOpen(true);
  };

  const openEditModal = (subId: string) => {
    const sub = subjects.find(s => s.id === subId);
    if (sub) {
      setEditingSubId(subId);
      setName(sub.name);
      setMinRequired(sub.minRequired);
      setInitialAttended(sub.initialAttended);
      setInitialTotal(sub.initialTotal);
      setIsEditOpen(true);
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addSubject(name, Number(minRequired), Number(initialAttended), Number(initialTotal));
    setIsAddOpen(false);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    editSubject(editingSubId, name, Number(minRequired), Number(initialAttended), Number(initialTotal));
    setIsEditOpen(false);
  };

  return (
    <div id="dashboard-tab" className="space-y-6">
      {/* Active Semester Name Banner */}
      <div className="flex items-center justify-between bg-white dark:bg-zinc-900 px-5 py-4 rounded-2xl border border-zinc-100 dark:border-zinc-800 shadow-sm">
        <div>
          <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">Current Session</span>
          <h2 className="text-lg font-extrabold text-zinc-900 dark:text-white mt-0.5">
            {activeSem ? activeSem.name : 'No Active Semester'}
          </h2>
        </div>
        <button
          onClick={openAddModal}
          disabled={!activeSem}
          className="flex items-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-100 dark:disabled:bg-zinc-800 disabled:text-zinc-400 text-white rounded-xl text-sm font-semibold shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          <span>Add Subject</span>
        </button>
      </div>

      {activeSubjects.length === 0 && activeSem && (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 p-8 rounded-3xl text-center shadow-sm">
          <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Plus className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-zinc-800 dark:text-white text-base">No Subjects Yet</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-xs mx-auto">
            Get started by adding subjects for this semester along with the attendance requirements.
          </p>
          <button
            onClick={openAddModal}
            className="mt-4 px-4 py-2 bg-indigo-600 text-white font-semibold text-xs rounded-xl hover:bg-indigo-500 transition shadow-sm cursor-pointer"
          >
            Create Your First Subject
          </button>
        </div>
      )}

      {!activeSem && (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 p-8 rounded-3xl text-center shadow-sm max-w-lg mx-auto space-y-6">
          <div className="w-14 h-14 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-500 rounded-2xl flex items-center justify-center mx-auto">
            <CalendarDays className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h3 className="font-extrabold text-zinc-900 dark:text-white text-base">No Active Semester</h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-xs mx-auto leading-relaxed">
              Create a new semester or select an existing one to start tracking your attendance and schedule.
            </p>
          </div>

          {/* Quick list of existing semesters to activate */}
          {semesters.length > 0 && (
            <div className="space-y-2 max-w-xs mx-auto">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">Activate an Existing Semester</span>
              <div className="grid grid-cols-1 gap-2 max-h-[120px] overflow-y-auto pr-1">
                {semesters.map(sem => (
                  <button
                    key={sem.id}
                    onClick={() => selectSemester(sem.id)}
                    className="p-2.5 text-xs font-bold text-zinc-700 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-100 dark:border-zinc-800 rounded-xl transition text-center cursor-pointer"
                  >
                    {sem.name}
                  </button>
                ))}
              </div>
              <div className="flex items-center my-4">
                <div className="flex-1 border-t border-zinc-100 dark:border-zinc-800"></div>
                <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">or</span>
                <div className="flex-1 border-t border-zinc-100 dark:border-zinc-800"></div>
              </div>
            </div>
          )}

          {/* Inline Create Form */}
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              if (newSemName.trim()) {
                addSemester(newSemName.trim());
                setNewSemName('');
              }
            }} 
            className="flex gap-2 max-w-xs mx-auto pt-2"
          >
            <input
              type="text"
              required
              placeholder="e.g. Semester 6"
              value={newSemName}
              onChange={e => setNewSemName(e.target.value)}
              className="flex-1 px-3 py-2 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-white placeholder:text-zinc-400 text-xs focus:outline-none"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl shadow-sm transition shrink-0 cursor-pointer"
            >
              Create Semester
            </button>
          </form>
        </div>
      )}

      {activeSubjects.length > 0 && (
        <>
          {/* Overall Attendance Summary Cards (Bento style) */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {/* Overall Attendance Percentage */}
            <div className="bg-white dark:bg-zinc-900 p-4.5 rounded-2xl border border-zinc-100 dark:border-zinc-800 shadow-sm flex flex-col justify-between">
              <span className="text-xs font-semibold text-zinc-400 dark:text-zinc-500">Overall Ratio</span>
              <div className="my-2.5">
                <span className="text-3xl font-black text-zinc-900 dark:text-white">
                  {overall.percentage.toFixed(1)}%
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px]">
                <TrendingUp className={`w-3.5 h-3.5 ${overall.percentage >= overall.required ? 'text-emerald-500' : 'text-rose-500'}`} />
                <span className={overall.percentage >= overall.required ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-rose-600 dark:text-rose-400 font-semibold'}>
                  {overall.percentage >= overall.required ? 'On Track' : 'Critically Low'}
                </span>
              </div>
            </div>

            {/* Total Classes Attended vs Held */}
            <div className="bg-white dark:bg-zinc-900 p-4.5 rounded-2xl border border-zinc-100 dark:border-zinc-800 shadow-sm flex flex-col justify-between">
              <span className="text-xs font-semibold text-zinc-400 dark:text-zinc-500">Classes Tracking</span>
              <div className="my-2.5 flex items-baseline gap-1">
                <span className="text-2xl font-extrabold text-zinc-800 dark:text-white">{overall.attended}</span>
                <span className="text-xs text-zinc-400">/ {overall.total} attended</span>
              </div>
              <span className="text-[10px] text-zinc-400">Sum of initial + logged classes</span>
            </div>

            {/* Total Missed (Bunked) Classes */}
            <div className="bg-white dark:bg-zinc-900 p-4.5 rounded-2xl border border-zinc-100 dark:border-zinc-800 shadow-sm flex flex-col justify-between">
              <span className="text-xs font-semibold text-zinc-400 dark:text-zinc-500">Classes Missed</span>
              <div className="my-2.5">
                <span className="text-2xl font-extrabold text-rose-500 dark:text-rose-400">
                  {activeSubjects.reduce((acc, sub) => acc + calculateSubjectStats(sub, activeLogs).bunked, 0)}
                </span>
                <span className="text-[10px] text-zinc-400 ml-1">classes</span>
              </div>
              <span className="text-[10px] text-zinc-400">Total absences in current sem</span>
            </div>

            {/* Overall Required (Target) */}
            <div className="bg-white dark:bg-zinc-900 p-4.5 rounded-2xl border border-zinc-100 dark:border-zinc-800 shadow-sm flex flex-col justify-between">
              <span className="text-xs font-semibold text-zinc-400 dark:text-zinc-500">Target Maintain</span>
              <div className="my-2.5">
                <span className="text-2xl font-extrabold text-indigo-500 dark:text-indigo-400">
                  {overall.required.toFixed(0)}%
                </span>
              </div>
              <span className="text-[10px] text-zinc-400">Average threshold of subjects</span>
            </div>
          </div>

          {/* Quick Info Box / Smart Attendance Tip */}
          <div className="bg-amber-500/5 border border-amber-500/10 dark:border-amber-500/5 p-4 rounded-2xl flex gap-3 text-zinc-700 dark:text-zinc-300">
            <Sparkles className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <span className="font-bold text-amber-800 dark:text-amber-400">Smart Bunk Strategy</span>
              <p className="leading-relaxed text-zinc-500 dark:text-zinc-400">
                You have a {activeSubjects.filter(sub => calculateSubjectStats(sub, activeLogs).status === 'safe').length} / {activeSubjects.length} subjects in the <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Safe Zone</span>. Use quick action buttons <Check className="inline w-3 h-3 text-emerald-500" /> / <X className="inline w-3 h-3 text-rose-500" /> below to log attendance for <strong>Today</strong> instantly.
              </p>
            </div>
          </div>

          {/* Active Subjects List */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Subject-Wise Record</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeSubjects.map((subject) => {
                const stats = calculateSubjectStats(subject, activeLogs);
                const progressColor = 
                  stats.status === 'safe' ? 'bg-emerald-500' :
                  stats.status === 'warning' ? 'bg-amber-500' : 'bg-rose-500';

                const badgeBg = 
                  stats.status === 'safe' ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400' :
                  stats.status === 'warning' ? 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400' : 
                  'bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400';

                return (
                  <motion.div
                    key={subject.id}
                    layout
                    className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 p-5 rounded-2xl shadow-sm flex flex-col justify-between hover:border-zinc-200 dark:hover:border-zinc-700 transition"
                  >
                    {/* Subject Header */}
                    <div className="flex items-start justify-between gap-2.5 mb-3">
                      <div>
                        <h4 className="font-bold text-zinc-900 dark:text-white leading-tight">
                          {subject.name}
                        </h4>
                        <span className="text-[10px] text-zinc-400 font-mono mt-1 block">
                          Goal: maintain {subject.minRequired}%
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => openEditModal(subject.id)}
                          className="p-1.5 text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800 transition"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => deleteSubject(subject.id)}
                          className="p-1.5 text-zinc-400 hover:text-rose-500 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Progress Bar & Numerical values */}
                    <div className="space-y-2 mb-4">
                      <div className="flex justify-between items-baseline text-xs">
                        <span className="font-mono text-zinc-400">
                          {stats.attended} attended / {stats.total} classes
                        </span>
                        <span className="font-black text-zinc-800 dark:text-white text-sm">
                          {stats.percentage.toFixed(1)}%
                        </span>
                      </div>
                      
                      {/* Sub progress bar */}
                      <div className="w-full h-2.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-300 ${progressColor}`}
                          style={{ width: `${Math.min(100, stats.percentage)}%` }}
                        />
                      </div>
                    </div>

                    {/* Bunk advice / Safety status indicator */}
                    <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/40 text-xs flex items-center justify-between gap-2 mb-4">
                      <div className="flex items-center gap-1.5">
                        <Info className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                        <span className="text-zinc-500 dark:text-zinc-400">
                          {stats.status === 'safe' ? (
                            <>Can safely bunk <strong className="text-emerald-600 dark:text-emerald-400">{stats.classesCanBunk}</strong> classes</>
                          ) : (
                            <>Must attend next <strong className="text-rose-600 dark:text-rose-400">{stats.classesToAttend}</strong> classes</>
                          )}
                        </span>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${badgeBg}`}>
                        {stats.status === 'safe' ? 'Safe' : stats.status === 'warning' ? 'Borderline' : 'Alert'}
                      </span>
                    </div>

                    {/* Quick Mark actions for Today */}
                    <div className="border-t border-zinc-50 dark:border-zinc-800 pt-3 flex items-center justify-between">
                      <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                        Log Today:
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleQuickMark(subject.id, 'present')}
                          className="flex items-center gap-1 px-3 py-1.5 bg-emerald-500/10 dark:bg-emerald-500/5 hover:bg-emerald-500 hover:text-white text-emerald-600 dark:text-emerald-400 text-xs font-semibold rounded-lg transition"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Present</span>
                        </button>
                        <button
                          onClick={() => handleQuickMark(subject.id, 'absent')}
                          className="flex items-center gap-1 px-3 py-1.5 bg-rose-500/10 dark:bg-rose-500/5 hover:bg-rose-500 hover:text-white text-rose-600 dark:text-rose-400 text-xs font-semibold rounded-lg transition"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Absent</span>
                        </button>
                        <button
                          onClick={() => handleQuickMark(subject.id, 'cancelled')}
                          className="flex items-center gap-1 px-2.5 py-1.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-400 text-xs font-semibold rounded-lg transition"
                        >
                          <Minus className="w-3.5 h-3.5" />
                          <span>Off</span>
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Add Subject Modal */}
      <AnimatePresence>
        {isAddOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-zinc-900 rounded-2xl w-full max-w-md p-6 border border-zinc-100 dark:border-zinc-800 shadow-xl"
            >
              <h3 className="text-lg font-bold text-zinc-900 dark:text-white mb-4">Add New Subject</h3>
              <form onSubmit={handleAddSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 uppercase mb-1">Subject Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Operating Systems"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-white text-sm"
                  />
                </div>
                
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-500 uppercase mb-1">Min Required (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      required
                      value={minRequired}
                      onChange={e => setMinRequired(Number(e.target.value))}
                      className="w-full px-3 py-2.5 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-white text-sm text-center font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-zinc-500 uppercase mb-1 leading-tight">Starting Attended</label>
                    <input
                      type="number"
                      min="0"
                      value={initialAttended}
                      onChange={e => setInitialAttended(Number(e.target.value))}
                      className="w-full px-3 py-2.5 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-white text-sm text-center font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-zinc-500 uppercase mb-1 leading-tight">Starting Total</label>
                    <input
                      type="number"
                      min="0"
                      value={initialTotal}
                      onChange={e => setInitialTotal(Number(e.target.value))}
                      className="w-full px-3 py-2.5 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-white text-sm text-center font-mono"
                    />
                  </div>
                </div>

                <div className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl text-[11px] text-zinc-500 flex gap-2">
                  <Info className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                  <p>
                    <strong>Starting classes</strong> allow you to quick-setup. If you already have 10/12 classes completed, enter them here so your cumulative ratio starts correctly. Daily check-ins will add on top!
                  </p>
                </div>

                <div className="flex gap-2 justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setIsAddOpen(false)}
                    className="px-4 py-2 text-zinc-500 text-sm font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-xl transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl transition shadow-sm"
                  >
                    Save Subject
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Subject Modal */}
      <AnimatePresence>
        {isEditOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-zinc-900 rounded-2xl w-full max-w-md p-6 border border-zinc-100 dark:border-zinc-800 shadow-xl"
            >
              <h3 className="text-lg font-bold text-zinc-900 dark:text-white mb-4">Edit Subject</h3>
              <form onSubmit={handleEditSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 uppercase mb-1">Subject Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-white text-sm"
                  />
                </div>
                
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-500 uppercase mb-1">Min Required (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      required
                      value={minRequired}
                      onChange={e => setMinRequired(Number(e.target.value))}
                      className="w-full px-3 py-2.5 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-white text-sm text-center font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-zinc-500 uppercase mb-1 leading-tight">Starting Attended</label>
                    <input
                      type="number"
                      min="0"
                      value={initialAttended}
                      onChange={e => setInitialAttended(Number(e.target.value))}
                      className="w-full px-3 py-2.5 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-white text-sm text-center font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-zinc-500 uppercase mb-1 leading-tight">Starting Total</label>
                    <input
                      type="number"
                      min="0"
                      value={initialTotal}
                      onChange={e => setInitialTotal(Number(e.target.value))}
                      className="w-full px-3 py-2.5 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-white text-sm text-center font-mono"
                    />
                  </div>
                </div>

                <div className="flex gap-2 justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setIsEditOpen(false)}
                    className="px-4 py-2 text-zinc-500 text-sm font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-xl transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl transition shadow-sm"
                  >
                    Save Changes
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
