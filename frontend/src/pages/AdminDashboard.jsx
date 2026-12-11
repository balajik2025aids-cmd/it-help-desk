import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ticket, Clock, Loader2, CheckCircle2, Trash2, Eye } from 'lucide-react';
import { getDashboardStats } from '../services/dashboardService';
import { assignTicket, deleteTicket, getTickets, updateTicketStatus } from '../services/ticketService';
import { fetchAgents } from '../services/authService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { StatCard } from '../components/StatCard';
import { TicketCharts } from '../components/TicketCharts';
import { PriorityBadge } from '../components/Badges';
import { LoadingSpinner } from '../components/LoadingSpinner';

export const AdminDashboard = () => {
  const { showSuccess, showError } = useToast();

  const [stats, setStats] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [agents, setAgents] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const params = statusFilter !== 'All' ? { status: statusFilter } : {};
      const [statsRes, ticketsRes, agentsRes] = await Promise.all([
        getDashboardStats(),
        getTickets(params),
        fetchAgents()
      ]);
      setStats(statsRes.stats);
      setTickets(ticketsRes.tickets || []);
      setAgents(agentsRes.agents || []);
    } catch (err) {
      showError(getErrorMessage(err, 'Failed to load admin dashboard'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, showError]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleAssign = async (ticketId, agentId) => {
    setBusyId(ticketId);
    try {
      await assignTicket(ticketId, agentId || null);
      showSuccess('Agent assigned successfully');
      await loadAdminData();
    } catch (err) {
      showError(getErrorMessage(err, 'Failed to assign agent'));
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusChange = async (ticketId, status) => {
    setBusyId(ticketId);
    try {
      await updateTicketStatus(ticketId, { status });
      showSuccess(`Ticket status set to ${status}`);
      await loadAdminData();
    } catch (err) {
      showError(getErrorMessage(err, 'Failed to update status'));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (ticketId) => {
    if (!window.confirm('Delete this ticket permanently?')) return;
    setBusyId(ticketId);
    try {
      await deleteTicket(ticketId);
      showSuccess('Ticket deleted');
      await loadAdminData();
    } catch (err) {
      showError(getErrorMessage(err, 'Failed to delete ticket'));
    } finally {
      setBusyId(null);
    }
  };

  if (loading && !stats) return <LoadingSpinner label="Loading admin console..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Helpdesk Console</h1>
          <p className="text-sm text-slate-500">
            Assign IT support agents, oversee all tickets, and monitor SLA metrics.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 rounded-xl border border-slate-300 text-sm bg-white font-medium"
        >
          <option value="All">All Statuses</option>
          <option value="Open">Open</option>
          <option value="In Progress">In Progress</option>
          <option value="Resolved">Resolved</option>
          <option value="Closed">Closed</option>
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Tickets" value={stats?.totalTickets} icon={Ticket} color="blue" />
        <StatCard title="Open Tickets" value={stats?.openTickets} icon={Clock} color="amber" />
        <StatCard title="In Progress" value={stats?.inProgressTickets} icon={Loader2} color="indigo" />
        <StatCard title="Resolved Tickets" value={stats?.resolvedTickets} icon={CheckCircle2} color="emerald" />
      </div>

      <TicketCharts byPriority={stats?.byPriority} byStatus={stats?.byStatus} />

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">All Support Tickets ({tickets.length})</h2>
          <span className="text-xs text-slate-500">{agents.length} available agents/admins</span>
        </div>

        {loading ? (
          <LoadingSpinner label="Refreshing tickets..." />
        ) : tickets.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No tickets found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="px-5 py-3">Ticket ID</th>
                  <th className="px-5 py-3">Issue</th>
                  <th className="px-5 py-3">Priority</th>
                  <th className="px-5 py-3">Assign Agent</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {tickets.map((ticket) => (
                  <tr key={ticket._id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-brand-600">
                      {ticket.ticketId}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900 max-w-xs truncate">
                        {ticket.issueTitle}
                      </p>
                      <p className="text-xs text-slate-500">{ticket.userName}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <PriorityBadge priority={ticket.priority} />
                    </td>
                    <td className="px-5 py-3.5">
                      <select
                        value={ticket.assignedAgent?._id || ''}
                        disabled={busyId === ticket._id}
                        onChange={(e) => handleAssign(ticket._id, e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white max-w-[160px]"
                      >
                        <option value="">Unassigned</option>
                        {agents.map((ag) => (
                          <option key={ag._id} value={ag._id}>
                            {ag.name} ({ag.role})
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-3.5">
                      <select
                        value={ticket.status}
                        disabled={busyId === ticket._id}
                        onChange={(e) => handleStatusChange(ticket._id, e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      >
                        <option value="Open">Open</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                        <option value="Closed">Closed</option>
                      </select>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/tickets/${ticket._id}`}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                          title="View Ticket"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => handleDelete(ticket._id)}
                          disabled={busyId === ticket._id}
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700"
                          title="Delete Ticket"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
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
