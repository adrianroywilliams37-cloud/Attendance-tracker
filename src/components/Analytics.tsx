import React from 'react';
import { useAttendance } from '../context/AttendanceContext';
import { calculateOverallStats, calculateSubjectStats } from '../utils/attendance';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  ReferenceLine
} from 'recharts';
import { Award, AlertTriangle, HelpCircle, CheckCircle2 } from 'lucide-react';

export const Analytics: React.FC = () => {
  const { semesters, subjects, logs } = useAttendance();

  const activeSem = semesters.find(s => s.isActive);
  const activeSubjects = activeSem ? subjects.filter(s => s.semesterId === activeSem.id) : [];
  const activeLogs = activeSem ? logs.filter(l => l.semesterId === activeSem.id) : [];

  const overall = calculateOverallStats(activeSubjects, activeLogs);

  if (activeSubjects.length === 0) {
    return (
      <div id="analytics-tab" className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 p-8 rounded-3xl text-center shadow-sm">
        <p className="text-sm text-zinc-500 dark:text-zinc-400">Please add some subjects and attendance logs to view visual charts.</p>
      </div>
    );
  }

  // Data for subject bar chart comparison
  const barChartData = activeSubjects.map(sub => {
    const stats = calculateSubjectStats(sub, activeLogs);
    return {
      name: sub.name.length > 15 ? `${sub.name.slice(0, 12)}...` : sub.name,
      current: Number(stats.percentage.toFixed(1)),
      required: sub.minRequired
    };
  });

  // Data for Pie chart: overall presents vs absents
  const totalBunked = activeSubjects.reduce((acc, sub) => acc + calculateSubjectStats(sub, activeLogs).bunked, 0);
  const pieChartData = [
    { name: 'Attended', value: overall.attended },
    { name: 'Missed', value: totalBunked }
  ];
  const COLORS = ['#10b981', '#f43f5e'];

  // Trend Chart data (recent daily presence/absence records log cumulative trend)
  // Let's build a chronological weekly or bi-weekly breakdown or simply cumulative logs.
  // To keep it simple and accurate, let's group the logs of the last 7 dates that had logs.
  const uniqueDates = Array.from(new Set(activeLogs.map(log => log.date)))
    .sort()
    .slice(-10); // take last 10 log dates

  const lineChartData = (uniqueDates as string[]).map(dateStr => {
    // calculate attendance state on that date
    const upToDateLogs = activeLogs.filter(log => log.date <= dateStr);
    const cumulativeStats = calculateOverallStats(activeSubjects, upToDateLogs);
    return {
      date: new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      percentage: Number(cumulativeStats.percentage.toFixed(1))
    };
  });

  return (
    <div id="analytics-tab" className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-100 dark:border-zinc-800 shadow-sm flex items-center gap-4">
          <div className="p-3.5 bg-emerald-500/10 dark:bg-emerald-500/5 text-emerald-600 dark:text-emerald-400 rounded-2xl shrink-0">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block">Top Performer</span>
            <span className="font-extrabold text-xs text-zinc-800 dark:text-white mt-0.5 block truncate max-w-[150px]">
              {activeSubjects.reduce((top, sub) => {
                const subStats = calculateSubjectStats(sub, activeLogs);
                const topStats = calculateSubjectStats(top, activeLogs);
                return subStats.percentage > topStats.percentage ? sub : top;
              }, activeSubjects[0]).name}
            </span>
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 block">
              {Math.max(...activeSubjects.map(s => calculateSubjectStats(s, activeLogs).percentage)).toFixed(1)}% attendance
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-100 dark:border-zinc-800 shadow-sm flex items-center gap-4">
          <div className="p-3.5 bg-rose-500/10 dark:bg-rose-500/5 text-rose-600 dark:text-rose-400 rounded-2xl shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block">Critical Subject</span>
            {activeSubjects.some(sub => calculateSubjectStats(sub, activeLogs).percentage < sub.minRequired) ? (
              <>
                <span className="font-extrabold text-xs text-zinc-800 dark:text-white mt-0.5 block truncate max-w-[150px]">
                  {activeSubjects.reduce((worst, sub) => {
                    const subStats = calculateSubjectStats(sub, activeLogs);
                    const worstStats = calculateSubjectStats(worst, activeLogs);
                    return subStats.percentage < worstStats.percentage ? sub : worst;
                  }, activeSubjects[0]).name}
                </span>
                <span className="text-xs font-bold text-rose-500 mt-0.5 block">
                  {Math.min(...activeSubjects.map(s => calculateSubjectStats(s, activeLogs).percentage)).toFixed(1)}% (below required)
                </span>
              </>
            ) : (
              <>
                <span className="font-extrabold text-xs text-zinc-800 dark:text-white mt-0.5 block">All Subjects Safe</span>
                <span className="text-[10px] text-emerald-600 font-bold mt-0.5 block">No critical warning status</span>
              </>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-100 dark:border-zinc-800 shadow-sm flex items-center gap-4">
          <div className="p-3.5 bg-indigo-500/10 dark:bg-indigo-500/5 text-indigo-600 dark:text-indigo-400 rounded-2xl shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block">Semester Status</span>
            <span className="font-extrabold text-xs text-zinc-800 dark:text-white mt-0.5 block">
              {overall.percentage >= overall.required ? 'Passable Attendance' : 'Shortage Threat'}
            </span>
            <span className="text-[10px] text-zinc-500 mt-0.5 block">
              Target: {overall.required.toFixed(0)}% | Current: {overall.percentage.toFixed(1)}%
            </span>
          </div>
        </div>
      </div>

      {/* Visual Charts Layout (Grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Subject-Wise Goal Bar Chart */}
        <div className="bg-white dark:bg-zinc-900 p-5 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-sm">
          <h3 className="font-extrabold text-zinc-800 dark:text-white text-sm mb-4">Subject-wise vs Goal Threshold</h3>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barChartData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f4f4f5" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="#a1a1aa" />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} stroke="#a1a1aa" />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="current" name="Current %" fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="required" name="Required Threshold" fill="#e4e4e7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Overall Attendance Donut Pie Chart */}
        <div className="bg-white dark:bg-zinc-900 p-5 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-sm flex flex-col justify-between">
          <h3 className="font-extrabold text-zinc-800 dark:text-white text-sm mb-2">Presents vs Absents Ratio</h3>
          <div className="h-[220px] relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute flex flex-col items-center">
              <span className="text-3xl font-black text-zinc-900 dark:text-white">
                {overall.percentage.toFixed(0)}%
              </span>
              <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Overall</span>
            </div>
          </div>
          <div className="flex justify-center gap-6 text-xs font-semibold pb-1">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-emerald-500 rounded-full" />
              <span className="text-zinc-600 dark:text-zinc-400">Attended Classes ({overall.attended})</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-rose-500 rounded-full" />
              <span className="text-zinc-600 dark:text-zinc-400">Missed Classes ({totalBunked})</span>
            </div>
          </div>
        </div>

        {/* Cumulative Trend Line Chart */}
        {lineChartData.length > 0 && (
          <div className="lg:col-span-2 bg-white dark:bg-zinc-900 p-5 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-sm">
            <h3 className="font-extrabold text-zinc-800 dark:text-white text-sm mb-4">Cumulative Attendance Trend Over Time</h3>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={lineChartData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="#a1a1aa" />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} stroke="#a1a1aa" />
                  <Tooltip />
                  <Line 
                    type="monotone" 
                    dataKey="percentage" 
                    name="Attendance Trend" 
                    stroke="#4f46e5" 
                    strokeWidth={3} 
                    dot={{ r: 4 }} 
                    activeDot={{ r: 6 }} 
                  />
                  <ReferenceLine y={overall.required} stroke="#f43f5e" strokeDasharray="3 3" label={{ value: 'Target', position: 'insideRight', fill: '#f43f5e', fontSize: 10 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
