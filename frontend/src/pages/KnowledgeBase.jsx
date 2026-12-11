import { useCallback, useEffect, useState } from 'react';
import { Search, BookOpen, Plus, X, ChevronDown, ChevronUp } from 'lucide-react';
import {
  createKnowledgeDoc,
  getKnowledgeDocs,
  searchKnowledgeDocs
} from '../services/knowledgeService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner } from '../components/LoadingSpinner';

const CATEGORIES = [
  'All',
  'Network',
  'Hardware',
  'Software',
  'Account & Access',
  'Email & Browser',
  'OS & Performance'
];

export const KnowledgeBase = () => {
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();

  const [docs, setDocs] = useState([]);
  const [category, setCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [cachedSearch, setCachedSearch] = useState(false);

  // Add Guide modal (Agent/Admin)
  const [showModal, setShowModal] = useState(false);
  const [newDoc, setNewDoc] = useState({
    title: '',
    category: 'Network',
    tags: '',
    content: '',
    stepsText: ''
  });
  const [savingDoc, setSavingDoc] = useState(false);

  const isStaff = ['agent', 'admin'].includes(user?.role);

  const loadAllDocs = useCallback(async () => {
    setLoading(true);
    setCachedSearch(false);
    try {
      const res = await getKnowledgeDocs(category);
      setDocs(res.documents || []);
    } catch (err) {
      showError(getErrorMessage(err, 'Failed to load knowledge base'));
    } finally {
      setLoading(false);
    }
  }, [category, showError]);

  useEffect(() => {
    if (!searchQuery.trim()) {
      loadAllDocs();
    }
  }, [category, searchQuery, loadAllDocs]);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      loadAllDocs();
      return;
    }

    setSearching(true);
    try {
      const res = await searchKnowledgeDocs(searchQuery.trim());
      setDocs(res.documents || []);
      setCachedSearch(Boolean(res.cached));
    } catch (err) {
      showError(getErrorMessage(err, 'Search failed'));
    } finally {
      setSearching(false);
    }
  };

  const handleCreateDoc = async (e) => {
    e.preventDefault();
    setSavingDoc(true);
    try {
      const steps = newDoc.stepsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      await createKnowledgeDoc({
        title: newDoc.title,
        category: newDoc.category,
        tags: newDoc.tags,
        content: newDoc.content,
        steps
      });

      showSuccess('Troubleshooting guide added!');
      setShowModal(false);
      setNewDoc({ title: '', category: 'Network', tags: '', content: '', stepsText: '' });
      setSearchQuery('');
      await loadAllDocs();
    } catch (err) {
      showError(getErrorMessage(err, 'Failed to add guide'));
    } finally {
      setSavingDoc(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">IT Knowledge Base</h1>
          <p className="text-sm text-slate-500">
            Self-service troubleshooting guides powering our RAG AI Assistant.
          </p>
        </div>

        {isStaff && (
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Guide
          </button>
        )}
      </div>

      {/* Search Bar */}
      <form
        onSubmit={handleSearch}
        className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row gap-3"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search guides (e.g., wifi disconnects, printer offline, blue screen)..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={searching}
            className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
          >
            {searching ? 'Searching...' : 'Search'}
          </button>
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Clear
            </button>
          )}
        </div>
      </form>

      {/* Category Pills */}
      {!searchQuery && (
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                category === cat
                  ? 'bg-brand-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {cachedSearch && (
        <div className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2 inline-block">
          Results served from Redis cache
        </div>
      )}

      {/* Documents List */}
      {loading || searching ? (
        <LoadingSpinner label="Loading troubleshooting guides..." />
      ) : docs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No matching troubleshooting guides found.
        </div>
      ) : (
        <div className="space-y-3">
          {docs.map((doc, idx) => {
            const docKey = doc._id || `${doc.title}-${idx}`;
            const isOpen = expandedId === docKey;
            return (
              <div
                key={docKey}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
              >
                <button
                  onClick={() => setExpandedId(isOpen ? null : docKey)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0 mt-0.5">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm sm:text-base font-bold text-slate-900">
                          {doc.title}
                        </h3>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                          {doc.category}
                        </span>
                        {doc.score !== undefined && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                            Match {Math.round(doc.score * 100)}%
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">{doc.content}</p>
                    </div>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-5 h-5 text-slate-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
                  )}
                </button>

                {isOpen && (
                  <div className="px-6 pb-5 pt-2 border-t border-slate-100 bg-slate-50/60 space-y-3">
                    <p className="text-sm text-slate-700">{doc.content}</p>
                    {doc.steps && doc.steps.length > 0 && (
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                          Troubleshooting Steps
                        </p>
                        <ol className="list-decimal list-inside space-y-1.5 text-sm text-slate-700">
                          {doc.steps.map((step, sIdx) => (
                            <li key={sIdx}>{step}</li>
                          ))}
                        </ol>
                      </div>
                    )}
                    {doc.tags && doc.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {doc.tags.map((tag) => (
                          <span
                            key={tag}
                            className="text-[11px] px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-500"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add Document Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Add Knowledge Base Guide</h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateDoc} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Title *</label>
                <input
                  type="text"
                  value={newDoc.title}
                  onChange={(e) => setNewDoc((p) => ({ ...p, title: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={newDoc.category}
                    onChange={(e) => setNewDoc((p) => ({ ...p, category: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tags (comma separated)</label>
                  <input
                    type="text"
                    value={newDoc.tags}
                    onChange={(e) => setNewDoc((p) => ({ ...p, tags: e.target.value }))}
                    placeholder="wifi, router, dns"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Summary *</label>
                <textarea
                  rows={2}
                  value={newDoc.content}
                  onChange={(e) => setNewDoc((p) => ({ ...p, content: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Troubleshooting Steps (one per line)
                </label>
                <textarea
                  rows={4}
                  value={newDoc.stepsText}
                  onChange={(e) => setNewDoc((p) => ({ ...p, stepsText: e.target.value }))}
                  placeholder="Step 1: Restart router&#10;Step 2: Run ipconfig /flushdns"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingDoc}
                  className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold"
                >
                  {savingDoc ? 'Saving...' : 'Save Guide'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
