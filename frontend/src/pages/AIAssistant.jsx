import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, Send, User, FileText, Sparkles, PlusCircle, AlertTriangle } from 'lucide-react';
import { getAIChatHistory, sendAIChatMessage } from '../services/aiService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';

const SAMPLE_PROMPTS = [
  'My laptop Wi-Fi keeps disconnecting and shows No Internet',
  'Windows is stuck on Automatic Repair during startup',
  'Office printer shows Offline and jobs are stuck in queue',
  'My account is locked after changing my password'
];

export const AIAssistant = () => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const navigate = useNavigate();
  const { showError } = useToast();
  const bottomRef = useRef(null);

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const res = await getAIChatHistory();
        const items = (res.history || []).slice().reverse();
        const formatted = [];
        for (const entry of items) {
          formatted.push({
            id: `${entry._id}-q`,
            role: 'user',
            text: entry.query
          });
          formatted.push({
            id: `${entry._id}-a`,
            role: 'assistant',
            query: entry.query,
            text: entry.answer,
            sources: entry.sources || [],
            matched: entry.matched,
            cached: entry.cached
          });
        }
        setMessages(formatted);
      } catch {
        // Non-fatal if history fails to load
      } finally {
        setLoadingHistory(false);
      }
    };
    loadHistory();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleSend = async (promptText) => {
    const query = (promptText ?? input).trim();
    if (!query || sending) return;

    const userMsg = { id: `u-${Date.now()}`, role: 'user', text: query };
    setMessages((prev) => [...prev, userMsg]);
    if (!promptText) setInput('');
    setSending(true);

    try {
      const res = await sendAIChatMessage(query);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          query,
          text: res.answer,
          sources: res.sources || [],
          matched: res.matched,
          cached: res.cached
        }
      ]);
    } catch (err) {
      const fallbackSources = err?.response?.data?.sources || [];
      const errMsg = getErrorMessage(err, 'AI service failed to respond.');
      showError(errMsg);
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          query,
          text: errMsg,
          sources: fallbackSources,
          matched: fallbackSources.length > 0,
          isError: true
        }
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleCreateTicketFromChat = (queryText, answerText) => {
    navigate('/tickets/new', {
      state: {
        issueTitle: queryText.slice(0, 120),
        issueDescription: `User Question:\n${queryText}\n\nAI Assistant Response:\n${answerText}`
      }
    });
  };

  return (
    <div className="max-w-5xl mx-auto flex flex-col h-[calc(100vh-8.5rem)] bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-200 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-base font-bold">AI Troubleshooting Assistant (RAG)</h1>
            <p className="text-xs text-slate-300">
              Searches the IT Knowledge Base first, then generates grounded steps via Gemini AI.
            </p>
          </div>
        </div>
        <button
          onClick={() => navigate('/tickets/new')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors"
        >
          <PlusCircle className="w-4 h-4" />
          Create Support Ticket
        </button>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-slate-50">
        {loadingHistory ? (
          <p className="text-center text-sm text-slate-500 py-6">Loading previous conversations...</p>
        ) : messages.length === 0 ? (
          <div className="max-w-2xl mx-auto text-center py-8 space-y-5">
            <div className="w-14 h-14 rounded-2xl bg-brand-100 text-brand-700 flex items-center justify-center mx-auto">
              <Sparkles className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">How can I help fix your IT issue?</h2>
              <p className="text-sm text-slate-500 mt-1">
                Ask about Wi-Fi, Windows startup, printers, VPN, software installs, or login errors.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
              {SAMPLE_PROMPTS.map((sample) => (
                <button
                  key={sample}
                  onClick={() => handleSend(sample)}
                  className="p-3 rounded-xl bg-white border border-slate-200 hover:border-brand-400 hover:bg-brand-50/40 text-xs font-medium text-slate-700 transition-all"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-lg bg-brand-600 text-white flex items-center justify-center shrink-0 mt-1">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-2xl rounded-2xl p-4 shadow-sm ${
                  msg.role === 'user'
                    ? 'bg-brand-600 text-white'
                    : msg.isError
                      ? 'bg-rose-50 border border-rose-200 text-rose-900'
                      : 'bg-white border border-slate-200 text-slate-800'
                }`}
              >
                {msg.role === 'assistant' && (
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      AI Troubleshooter
                    </span>
                    {msg.cached && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                        Redis Cached
                      </span>
                    )}
                    {msg.matched === false && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        <AlertTriangle className="w-3 h-3" />
                        No KB Match
                      </span>
                    )}
                  </div>
                )}

                <p className="text-sm whitespace-pre-line leading-relaxed">{msg.text}</p>

                {msg.sources && msg.sources.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <p className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5" />
                      Retrieved Knowledge Base Sources:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {msg.sources.map((src, idx) => (
                        <span
                          key={`${src.title}-${idx}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium"
                        >
                          {src.title}
                          {src.score !== undefined && (
                            <span className="text-[10px] text-slate-400">
                              ({Math.round(src.score * 100)}%)
                            </span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {msg.role === 'assistant' && msg.query && (
                  <div className="mt-3 pt-2 flex justify-end">
                    <button
                      onClick={() => handleCreateTicketFromChat(msg.query, msg.text)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:text-brand-700"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      Still need help? Create Support Ticket
                    </button>
                  </div>
                )}
              </div>

              {msg.role === 'user' && (
                <div className="w-8 h-8 rounded-lg bg-slate-800 text-white flex items-center justify-center shrink-0 mt-1">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))
        )}

        {sending && (
          <div className="flex gap-3 items-center text-slate-500 text-sm">
            <div className="w-8 h-8 rounded-lg bg-brand-600 text-white flex items-center justify-center">
              <Bot className="w-4 h-4 animate-pulse" />
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3 shadow-sm">
              Searching knowledge base & generating troubleshooting steps...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="p-4 bg-white border-t border-slate-200 flex gap-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Describe your technical issue (e.g., My printer is offline)..."
          className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
          disabled={sending}
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm font-semibold shadow-sm"
        >
          <Send className="w-4 h-4" />
          Send
        </button>
      </form>
    </div>
  );
};
