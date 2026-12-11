import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ticket, Clock, Loader2, CheckCircle2, Bot, PlusCircle, ArrowRight } from 'lucide-react';
import { getDashboardStats } from '../services/dashboardService';
import { getErrorMessage } from '../services/api';
import { StatCard } from '../components/StatCard';
import { TicketCharts } from '../components/TicketCharts';
import { StatusBadge, PriorityBadge } from '../components/Badges';
import { LoadingSpinner } from '../components/LoadingSpinner';

export const UserDashboard = () => {
  const [stats, setStats] = useState(null);
  const [cached, setCached] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadStats = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await getDashboardStats();
        setStats(res.stats);
        setCached(Boolean(res.cached));
      } catch (err) {
        setError(getErrorMessage(err, 'Unable to load dashboard stats'));
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);

  if (loading) return <LoadingSpinner label="Loading dashboard..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900">Helpdesk Dashboard</h1>
            {cached && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                Redis Cached
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 mt-0.5">
            Overview of support tickets, priorities, and recent activity.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/ai-assistant"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors"
          >
            <Bot className="w-4 h-4 text-brand-600" />
            AI Troubleshooter
          </Link>
          <Link
            to="/tickets/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            Create Ticket
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Tickets"
          value={stats?.totalTickets}
          icon={Ticket}
          color="blue"
        />
        <StatCard
          title="Open Tickets"
          value={stats?.openTickets}
          icon={Clock}
          color="amber"
        />
        <StatCard
          title="In Progress"
          value={stats?.inProgressTickets}
          icon={Loader2}
          color="indigo"
        />
        <StatCard
          title="Resolved Tickets"
          value={stats?.resolvedTickets}
          icon={CheckCircle2}
          color="emerald"
        />
      </div>

      {/* Charts */}
      <TicketCharts byPriority={stats?.byPriority} byStatus={stats?.byStatus} />

      {/* Recent Tickets */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Recent Tickets</h2>
            <p className="text-xs text-slate-500">Latest 5 support requests</p>
          </div>
          <Link
            to="/tickets"
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
          >
            View all <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {!stats?.recentTickets || stats.recentTickets.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No support tickets found yet. Try asking the AI Assistant or create your first ticket!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="px-6 py-3">Ticket ID</th>
                  <th className="px-6 py-3">Issue Title</th>
                  <th className="px-6 py-3">Category</th>
                  <th className="px-6 py-3">Priority</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {stats.recentTickets.map((ticket) => (
                  <tr key={ticket._id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-3.5 font-mono text-xs font-semibold text-brand-600">
                      <Link to={`/tickets/${ticket._id}`} className="hover:underline">
                        {ticket.ticketId}
                      </Link>
                    </td>
                    <td className="px-6 py-3.5 font-medium text-slate-900 max-w-xs truncate">
                      <Link to={`/tickets/${ticket._id}`} className="hover:text-brand-600">
                        {ticket.issueTitle}
                      </Link>
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">{ticket.category}</td>
                    <td className="px-6 py-3.5">
                      <PriorityBadge priority={ticket.priority} />
                    </td>
                    <td className="px-6 py-3.5">
                      <StatusBadge status={ticket.status} />
                    </td>
                    <td className="px-6 py-3.5 text-slate-500 text-xs">
                      {new Date(ticket.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
