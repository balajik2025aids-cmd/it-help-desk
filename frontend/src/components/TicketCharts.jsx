export const TicketCharts = ({ byPriority = {}, byStatus = {} }) => {
  const priorityItems = [
    { label: 'Low', count: byPriority.Low || 0, barColor: 'bg-slate-400' },
    { label: 'Medium', count: byPriority.Medium || 0, barColor: 'bg-sky-500' },
    { label: 'High', count: byPriority.High || 0, barColor: 'bg-orange-500' },
    { label: 'Critical', count: byPriority.Critical || 0, barColor: 'bg-rose-500' }
  ];

  const maxPriority = Math.max(1, ...priorityItems.map((i) => i.count));

  const statusItems = [
    { label: 'Open', count: byStatus.Open || 0, color: '#f59e0b', dot: 'bg-amber-500' },
    { label: 'In Progress', count: byStatus['In Progress'] || 0, color: '#3b82f6', dot: 'bg-blue-500' },
    { label: 'Resolved', count: byStatus.Resolved || 0, color: '#10b981', dot: 'bg-emerald-500' },
    { label: 'Closed', count: byStatus.Closed || 0, color: '#64748b', dot: 'bg-slate-500' }
  ];

  const totalStatus = statusItems.reduce((sum, item) => sum + item.count, 0);

  // Build SVG donut segments
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  let cumulativePercent = 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Ticket Priority Chart */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-base font-bold text-slate-900">Ticket Priority Chart</h3>
            <p className="text-xs text-slate-500">Distribution across severity levels</p>
          </div>
        </div>
        <div className="space-y-4">
          {priorityItems.map((item) => {
            const pct = Math.round((item.count / maxPriority) * 100);
            return (
              <div key={item.label}>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="font-medium text-slate-700">{item.label}</span>
                  <span className="font-semibold text-slate-900">{item.count}</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                  <div
                    className={`h-3 rounded-full transition-all duration-500 ${item.barColor}`}
                    style={{ width: `${item.count === 0 ? 0 : Math.max(pct, 6)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Ticket Status Chart */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-base font-bold text-slate-900">Ticket Status Chart</h3>
            <p className="text-xs text-slate-500">Current workflow breakdown</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="relative w-36 h-36 shrink-0">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 140 140">
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="#f1f5f9"
                strokeWidth="18"
              />
              {totalStatus > 0 &&
                statusItems.map((item) => {
                  if (item.count === 0) return null;
                  const percent = item.count / totalStatus;
                  const strokeDasharray = `${percent * circumference} ${circumference}`;
                  const strokeDashoffset = -cumulativePercent * circumference;
                  cumulativePercent += percent;
                  return (
                    <circle
                      key={item.label}
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="none"
                      stroke={item.color}
                      strokeWidth="18"
                      strokeDasharray={strokeDasharray}
                      strokeDashoffset={strokeDashoffset}
                    />
                  );
                })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold text-slate-900">{totalStatus}</span>
              <span className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                Total
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 flex-1 w-full">
            {statusItems.map((item) => {
              const pct = totalStatus > 0 ? Math.round((item.count / totalStatus) * 100) : 0;
              return (
                <div
                  key={item.label}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${item.dot}`} />
                    <span className="text-xs font-medium text-slate-700">{item.label}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-bold text-slate-900">{item.count}</span>
                    <span className="text-[11px] text-slate-400 ml-1">({pct}%)</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
