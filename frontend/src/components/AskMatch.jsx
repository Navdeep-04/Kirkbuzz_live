import { useState } from 'react';
import { apiRequest } from '../api/client';
import { Mic, MicOff, Sparkles } from 'lucide-react';

const QUICK_PROMPTS = [
  'What is the current score?',
  'Who is the top scorer?',
  'Who is the leading bowler?',
];

export function AskMatch({ matchId }) {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');

  async function askQuestion(q) {
    const trimmed = q.trim();
    if (!trimmed) return;
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(`/api/matches/${matchId}/ask`, {
        method: 'POST',
        body: { question: trimmed },
      });
      setAnswer(data.answer);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    askQuestion(question);
  }

  function handleVoice() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError('Voice input is not supported in this browser.');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    setListening(true);
    setError('');

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript || '';
      setQuestion(transcript);
      askQuestion(transcript);
    };
    recognition.onerror = () => setError('Could not capture voice. Please try again.');
    recognition.onend = () => setListening(false);
    recognition.start();
  }

  return (
    <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-white mb-2">
        <Sparkles className="w-4 h-4 text-purple-400" />
        Ask the Match (AI)
      </div>

      <div className="flex flex-wrap gap-1.5 mb-3">
        {QUICK_PROMPTS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => {
              setQuestion(p);
              askQuestion(p);
            }}
            className="text-xs px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700 hover:border-purple-500/60 hover:text-white transition"
          >
            {p}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about score, batters, bowlers..."
          aria-label="Ask a question about the match"
          className="flex-1 rounded-xl bg-slate-800 border border-slate-700 px-3 py-2 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-purple-500"
        />
        <button
          type="button"
          onClick={handleVoice}
          aria-label="Voice ask"
          title="Ask with voice"
          className={`px-3 py-2 rounded-xl border transition ${
            listening
              ? 'bg-rose-500/20 border-rose-500 text-rose-400 animate-pulse'
              : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
          }`}
        >
          {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 rounded-xl bg-purple-500 text-white text-sm font-semibold hover:bg-purple-400 disabled:opacity-50"
        >
          {loading ? '...' : 'Ask'}
        </button>
      </form>

      {error && <p className="mt-2 text-xs text-rose-400">{error}</p>}
      {answer && (
        <div className="mt-3 rounded-xl bg-slate-800/80 border border-purple-500/30 p-3 text-sm text-slate-100">
          {answer}
        </div>
      )}
    </section>
  );
}
