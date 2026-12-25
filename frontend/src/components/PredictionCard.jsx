import { useState } from 'react';
import { apiRequest } from '../api/client';
import { Target } from 'lucide-react';

const BUCKETS = ['0-5', '6-10', '11+'];

export function PredictionCard({ matchId, latestBall, user }) {
  const currentOver = latestBall?.over ?? 1;
  const nextOver = currentOver + 1;
  const [selected, setSelected] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submitPrediction(bucket) {
    if (!user) {
      setError('Please log in to submit predictions.');
      return;
    }
    setLoading(true);
    setError('');
    setMessage('');
    try {
      await apiRequest(`/api/matches/${matchId}/predictions`, {
        method: 'POST',
        body: { innings: latestBall?.innings ?? 1, over: nextOver, bucket },
      });
      setSelected(bucket);
      setMessage(`Locked in "${bucket}" for Over ${nextOver}!`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-white mb-1">
        <Target className="w-4 h-4 text-emerald-400" />
        Predict Over {nextOver} Runs
      </div>
      <p className="text-xs text-slate-400 mb-3">
        10 pts for exact bucket, 3 pts for adjacent bucket. Locks when Over {nextOver} starts.
      </p>

      <div className="grid grid-cols-3 gap-2">
        {BUCKETS.map((b) => (
          <button
            key={b}
            type="button"
            disabled={loading}
            onClick={() => submitPrediction(b)}
            className={`py-2.5 rounded-xl text-sm font-bold border transition ${
              selected === b
                ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                : 'bg-slate-800 text-slate-200 border-slate-700 hover:border-emerald-500/60'
            }`}
          >
            {b}
          </button>
        ))}
      </div>

      {message && <p className="mt-2 text-xs text-emerald-400">{message}</p>}
      {error && <p className="mt-2 text-xs text-rose-400">{error}</p>}
    </section>
  );
}
