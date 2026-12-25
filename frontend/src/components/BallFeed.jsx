export function BallFeed({ balls }) {
  if (!balls.length) {
    return (
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 text-center text-slate-400 text-sm">
        Waiting for the next delivery...
      </div>
    );
  }

  return (
    <div className="space-y-2.5" aria-label="Ball by ball feed">
      {balls.map((b) => (
        <article
          key={b.seq}
          className="rounded-xl bg-slate-900 border border-slate-800 p-3 flex items-start gap-3"
        >
          <div className="shrink-0 text-center">
            <div className="text-xs font-mono text-slate-400">
              {b.over - 1}.{b.ballInOver}
            </div>
            <div
              className={`mt-1 w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ${
                b.isWicket
                  ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                  : b.runs >= 4
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                    : 'bg-slate-800 text-slate-200'
              }`}
            >
              {b.isWicket ? 'W' : b.runs + b.extras}
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs text-slate-400">
              {b.bowler} to <span className="text-slate-200 font-medium">{b.batsman}</span>
            </div>
            <p className="text-sm text-slate-100 mt-0.5">
              {b.commentary || `${b.runs + b.extras} run(s)`}
            </p>
          </div>
        </article>
      ))}
    </div>
  );
}
