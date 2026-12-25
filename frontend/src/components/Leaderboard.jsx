import { Trophy } from 'lucide-react';

export function Leaderboard({ leaderboard }) {
  return (
    <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-white mb-3">
        <Trophy className="w-4 h-4 text-amber-400" />
        Live Leaderboard
      </div>
      {!leaderboard.length ? (
        <p className="text-xs text-slate-400">No predictions scored yet.</p>
      ) : (
        <ul className="space-y-2">
          {leaderboard.slice(0, 10).map((row) => (
            <li
              key={row.userId}
              className="flex items-center justify-between text-sm bg-slate-800/60 rounded-lg px-3 py-2"
            >
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-bold text-amber-400 w-5">#{row.rank}</span>
                <span className="text-slate-100 font-medium">{row.name}</span>
              </div>
              <span className="font-bold text-emerald-400">{row.points} pts</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
