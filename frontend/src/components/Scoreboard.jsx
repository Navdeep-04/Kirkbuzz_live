import { Activity } from 'lucide-react';

export function Scoreboard({ match, latestBall, status, recentBalls }) {
  const runs = latestBall?.totalRuns ?? match?.runs ?? 0;
  const wickets = latestBall?.totalWickets ?? match?.wickets ?? 0;
  const overs = latestBall?.oversText ?? '0.0';
  const runRate = latestBall?.runRate ?? 0;
  const fours = recentBalls.filter((b) => b.runs === 4).length;
  const sixes = recentBalls.filter((b) => b.runs === 6).length;

  return (
    <section
      aria-label="Live Scoreboard"
      className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 border border-slate-700/60 p-4 shadow-lg"
    >
      <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
        <span className="font-semibold uppercase tracking-wider text-emerald-400">
          {match?.title || 'India vs Australia - Live T20'}
        </span>
        <span
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full font-medium ${
            status === 'live'
              ? 'bg-emerald-500/15 text-emerald-400'
              : 'bg-amber-500/15 text-amber-400'
          }`}
        >
          <Activity className="w-3 h-3 animate-pulse" />
          {status === 'live' ? 'LIVE' : 'RECONNECTING'}
        </span>
      </div>

      <div className="flex items-baseline justify-between">
        <div>
          <div className="text-4xl font-extrabold tracking-tight text-white">
            {runs}/{wickets}
          </div>
          <div className="text-sm text-slate-300 mt-1">
            Overs: <span className="font-semibold text-white">{overs}</span> · CRR:{' '}
            <span className="font-semibold text-white">{runRate}</span> · 4s:{' '}
            <span className="font-semibold text-emerald-400">{fours}</span> · 6s:{' '}
            <span className="font-semibold text-purple-400">{sixes}</span>
          </div>
        </div>
        {latestBall && (
          <div className="text-right text-xs text-slate-300">
            <div>
              Batter: <span className="font-semibold text-white">{latestBall.batsman}</span>
            </div>
            <div>
              Bowler: <span className="font-semibold text-white">{latestBall.bowler}</span>
            </div>
          </div>
        )}
      </div>

      {recentBalls.length > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-700/60 flex items-center gap-1.5 overflow-x-auto">
          <span className="text-xs text-slate-400 mr-1">Recent:</span>
          {recentBalls.slice(0, 6).map((b) => (
            <span
              key={b.seq}
              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                b.isWicket
                  ? 'bg-rose-500 text-white'
                  : b.runs === 6
                    ? 'bg-purple-500 text-white'
                    : b.runs === 4
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-700 text-slate-200'
              }`}
            >
              {b.isWicket ? 'W' : b.extraType === 'wide' ? 'Wd' : b.runs}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
