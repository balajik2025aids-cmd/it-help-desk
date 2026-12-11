import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Trash2, Save, UserCheck, CheckCircle } from 'lucide-react';
import {
  assignTicket,
  deleteTicket,
  getTicketById,
  updateTicket,
  updateTicketStatus
} from '../services/ticketService';
import { fetchAgents } from '../services/authService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import { LoadingSpinner } from '../components/LoadingSpinner';

export const TicketDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();

  const [ticket, setTicket] = useState(null);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Staff action state
  const [statusInput, setStatusInput] = useState('Open');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [selectedAgent, setSelectedAgent] = useState('');
  const [saving, setSaving] = useState(false);

  // Edit mode for user/staff
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editPriority, setEditPriority] = useState('Medium');

  const isStaff = ['agent', 'admin'].includes(user?.role);
  const isAdmin = user?.role === 'admin';

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getTicketById(id);
      const t = res.ticket;
      setTicket(t);
      setStatusInput(t.status);
      setResolutionNotes(t.resolutionNotes || '');
      setSelectedAgent(t.assignedAgent?._id || '');
      setEditTitle(t.issueTitle);
      setEditDesc(t.issueDescription);
      setEditPriority(t.priority);

      if (isAdmin) {
        const agentsRes = await fetchAgents();
        setAgents(agentsRes.agents || []);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load ticket details'));
    } finally {
      setLoading(false);
    }
  }, [id, isAdmin]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await updateTicketStatus(ticket._id, {
        status: statusInput,
        resolutionNotes
      });
      setTicket(res.ticket);
      showSuccess('Ticket status and resolution notes updated');
    } catch (err) {
      showError(getErrorMessage(err, 'Failed to update status'));
    } finally {
      setSaving(false);
    }
  };

  const handleAssignAgent = async () => {
    setSaving(true);
    try {
      const res = await assignTicket(ticket._id, selectedAgent || null);
      setTicket(res.ticket);
      setStatusInput(res.ticket.status);
      showSuccess('Ticket assignment updated');
    } catch (err) {
      showError(getErrorMessage(err, 'Failed to assign agent'));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await updateTicket(ticket._id, {
        issueTitle: editTitle,
        issueDescription: editDesc,
        priority: editPriority
      });
      setTicket(res.ticket);
      setEditing(false);
      showSuccess('Ticket details updated');
    } catch (err) {
      showError(getErrorMessage(err, 'Failed to update ticket'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this ticket?')) return;
    try {
      await deleteTicket(ticket._id);
      showSuccess('Ticket deleted');
      navigate('/tickets');
    } catch (err) {
      showError(getErrorMessage(err, 'Failed to delete ticket'));
    }
  };

  if (loading) return <LoadingSpinner label="Loading ticket details..." />;

  if (error || !ticket) {
    return (
      <div className="space-y-4">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" /> Go Back
        </button>
        <div className="p-5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error || 'Ticket not found'}
        </div>
      </div>
    );
  }

  const canModify =
    isAdmin || ticket.user?._id === user?._id || ticket.user === user?._id;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-sm font-bold text-brand-600">
                {ticket.ticketId}
              </span>
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
              {ticket.issueTitle}
            </h1>
          </div>
        </div>

        {canModify && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setEditing((prev) => !prev)}
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
            >
              {editing ? 'Cancel Edit' : 'Edit Ticket'}
            </button>
            <button
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Ticket Content */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            {editing ? (
              <form onSubmit={handleSaveEdit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Issue Title
                  </label>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Priority
                  </label>
                  <select
                    value={editPriority}
                    onChange={(e) => setEditPriority(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Issue Description
                  </label>
                  <textarea
                    rows={4}
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold"
                >
                  <Save className="w-4 h-4" />
                  Save Changes
                </button>
              </form>
            ) : (
              <>
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Issue Description
                </h2>
                <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                  {ticket.issueDescription}
                </p>
              </>
            )}
          </div>

          {/* Resolution Notes */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                Resolution Notes
              </h2>
            </div>
            <p className="text-sm text-slate-700 whitespace-pre-line">
              {ticket.resolutionNotes ? (
                ticket.resolutionNotes
              ) : (
                <span className="text-slate-400 italic">
                  No resolution notes added yet. An IT support agent will update this once resolved.
                </span>
              )}
            </p>
          </div>

          {/* IT Agent / Admin Status Update Panel */}
          {isStaff && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h2 className="text-base font-bold text-slate-900 mb-4">
                Update Ticket Status & Resolution
              </h2>
              <form onSubmit={handleStatusUpdate} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Ticket Status
                  </label>
                  <select
                    value={statusInput}
                    onChange={(e) => setStatusInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="Open">Open</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Resolution Notes
                  </label>
                  <textarea
                    rows={3}
                    value={resolutionNotes}
                    onChange={(e) => setResolutionNotes(e.target.value)}
                    placeholder="Document the troubleshooting steps or resolution..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Updating...' : 'Update Status'}
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Metadata & Admin Assignment Sidebar */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4 text-sm">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              Ticket Metadata
            </h2>
            <div>
              <p className="text-xs text-slate-400">Reported By</p>
              <p className="font-semibold text-slate-900">{ticket.userName}</p>
              <p className="text-xs text-slate-500">{ticket.email}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Category</p>
              <p className="font-medium text-slate-800">{ticket.category}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Assigned Agent</p>
              <p className="font-medium text-slate-800">
                {ticket.assignedAgent
                  ? `${ticket.assignedAgent.name} (${ticket.assignedAgent.role})`
                  : 'Unassigned'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Created Date</p>
              <p className="text-slate-700">{new Date(ticket.createdAt).toLocaleString()}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Last Updated</p>
              <p className="text-slate-700">{new Date(ticket.updatedAt).toLocaleString()}</p>
            </div>
          </div>

          {isAdmin && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-brand-600" />
                <h2 className="text-sm font-bold text-slate-900">Assign IT Agent</h2>
              </div>
              <select
                value={selectedAgent}
                onChange={(e) => setSelectedAgent(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="">-- Unassigned --</option>
                {agents.map((ag) => (
                  <option key={ag._id} value={ag._id}>
                    {ag.name} ({ag.role})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAssignAgent}
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
              >
                {saving ? 'Assigning...' : 'Save Assignment'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
