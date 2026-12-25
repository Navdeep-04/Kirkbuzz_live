import { useState } from 'react';
import { apiRequest } from '../api/client';
import { MessageSquare, Send } from 'lucide-react';

export function FanChat({ matchId, messages, user }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  async function handleSend(e) {
    e.preventDefault();
    if (!text.trim()) return;
    if (!user) {
      setError('Please log in to chat.');
      return;
    }
    setSending(true);
    setError('');
    try {
      await apiRequest(`/api/matches/${matchId}/chat`, {
        method: 'POST',
        body: { text: text.trim() },
      });
      setText('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-col h-96">
      <div className="flex items-center gap-2 text-sm font-semibold text-white mb-3">
        <MessageSquare className="w-4 h-4 text-sky-400" />
        Fan Chat
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 pr-1">
        {!messages.length ? (
          <p className="text-xs text-slate-400">No messages yet. Say hi!</p>
        ) : (
          messages.map((m) => (
            <div key={m._id} className="text-sm bg-slate-800/70 rounded-lg px-3 py-2">
              <span className="font-semibold text-sky-400 mr-2">{m.userName}:</span>
              <span className="text-slate-100">{m.text}</span>
            </div>
          ))
        )}
      </div>

      {error && <p className="text-xs text-rose-400 mt-2">{error}</p>}

      <form onSubmit={handleSend} className="mt-3 flex gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={user ? 'Cheer for your team...' : 'Log in to chat'}
          aria-label="Chat message"
          className="flex-1 rounded-xl bg-slate-800 border border-slate-700 px-3 py-2 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-sky-500"
        />
        <button
          type="submit"
          disabled={sending}
          aria-label="Send chat message"
          className="px-3 py-2 rounded-xl bg-sky-500 text-slate-950 font-semibold hover:bg-sky-400 disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </section>
  );
}
