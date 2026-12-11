import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ticket, Clock, Loader2, CheckCircle2, Eye } from 'lucide-react';
import { getDashboardStats } from '../services/dashboardService';
import { getTickets, updateTicketStatus } from '../services/ticketService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { StatCard } from '../components/StatCard';
import { TicketCharts } from '../components/TicketCharts';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import { LoadingSpinner } from '../components/LoadingSpinner';

export const AgentDashboard = () => {
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();

  const [stats, setStats] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [tab, setTab] = useState('assigned');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, ticketsRes] = await Promise.all([
        getDashboardStats(),
        getTickets(tab === 'assigned' ? { assignedToMe: 'true' } : {})
      ]);
      setStats(statsRes.stats);
      setTickets(ticketsRes.tickets || []);
    } catch (err) {
      showError(getErrorMessage(err, 'Failed to load agent dashboard'));
    } finally {
      setLoading(false);
    }
  }, [tab, showError]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleQuickStatus = async (ticketId, newStatus) => {
    setUpdatingId(ticketId);
    try {
      await updateTicketStatus(ticketId, { status: newStatus });
      showSuccess(`Ticket updated to ${newStatus}`);
      await loadData();
    } catch (err) {
      showError(getErrorMessage(err, 'Status update failed'));
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading && !stats) return <LoadingSpinner label="Loading agent workspace..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">IT Support Agent Dashboard</h1>
          <p className="text-sm text-slate-500">
            Manage assigned tickets, update statuses, and resolve employee issues ({user?.name}).
          </p>
        </div>

        <div className="inline-flex bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setTab('assigned')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              tab === 'assigned' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Assigned to Me
          </button>
          <button
            onClick={() => setTab('all')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              tab === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            All Tickets Queue
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Tickets" value={stats?.totalTickets} icon={Ticket} color="blue" />
        <StatCard title="Open Tickets" value={stats?.openTickets} icon={Clock} color="amber" />
        <StatCard title="In Progress" value={stats?.inProgressTickets} icon={Loader2} color="indigo" />
        <StatCard title="Resolved Tickets" value={stats?.resolvedTickets} icon={CheckCircle2} color="emerald" />
      </div>

      <TicketCharts byPriority={stats?.byPriority} byStatus={stats?.byStatus} />

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-bold text-slate-900">
            {tab === 'assigned' ? 'My Assigned Tickets' : 'All Support Tickets'}
          </h2>
        </div>

        {loading ? (
          <LoadingSpinner label="Refreshing queue..." />
        ) : tickets.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No tickets in this queue right now.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="px-6 py-3">Ticket ID</th>
                  <th className="px-6 py-3">Issue</th>
                  <th className="px-6 py-3">Requester</th>
                  <th className="px-6 py-3">Priority</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Quick Status</th>
                  <th className="px-6 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {tickets.map((ticket) => (
                  <tr key={ticket._id} className="hover:bg-slate-50">
                    <td className="px-6 py-3.5 font-mono text-xs font-semibold text-brand-600">
                      {ticket.ticketId}
                    </td>
                    <td className="px-6 py-3.5 font-medium text-slate-900 max-w-xs truncate">
                      {ticket.issueTitle}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">{ticket.userName}</td>
                    <td className="px-6 py-3.5">
                      <PriorityBadge priority={ticket.priority} />
                    </td>
                    <td className="px-6 py-3.5">
                      <StatusBadge status={ticket.status} />
                    </td>
                    <td className="px-6 py-3.5">
                      <select
                        value={ticket.status}
                        disabled={updatingId === ticket._id}
                        onChange={(e) => handleQuickStatus(ticket._id, e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      >
                        <option value="Open">Open</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                        <option value="Closed">Closed</option>
                      </select>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <Link
                        to={`/tickets/${ticket._id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Open
                      </Link>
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
