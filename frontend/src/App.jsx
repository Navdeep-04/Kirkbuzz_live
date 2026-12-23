import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { useMatchSocket } from './hooks/useMatchSocket';
import { apiRequest } from './api/client';
import { Scoreboard } from './components/Scoreboard';
import { BallFeed } from './components/BallFeed';
import { PredictionCard } from './components/PredictionCard';
import { Leaderboard } from './components/Leaderboard';
import { FanChat } from './components/FanChat';
import { AskMatch } from './components/AskMatch';
import { LogOut, User } from 'lucide-react';

function AuthModal({ onClose }) {
  const { login, signup } = useAuth();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await signup(name, email, password);
      }
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-700 p-5">
        <h2 className="text-lg font-bold text-white mb-4">
          {mode === 'login' ? 'Log in to Krikbuzz Live' : 'Create Fan Account'}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'signup' && (
            <input
              type="text"
              required
              placeholder="Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl bg-slate-800 border border-slate-700 px-3 py-2 text-sm text-white"
            />
          )}
          <input
            type="email"
            required
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl bg-slate-800 border border-slate-700 px-3 py-2 text-sm text-white"
          />
          <input
            type="password"
            required
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl bg-slate-800 border border-slate-700 px-3 py-2 text-sm text-white"
          />
          {error && <p className="text-xs text-rose-400">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm hover:bg-emerald-400"
          >
            {loading ? 'Please wait...' : mode === 'login' ? 'Log In' : 'Sign Up'}
          </button>
        </form>
        <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
          <button
            type="button"
            onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
            className="text-emerald-400 hover:underline"
          >
            {mode === 'login' ? 'Need an account? Sign up' : 'Already have an account? Log in'}
          </button>
          <button type="button" onClick={onClose} className="hover:text-white">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

function MatchCentre() {
  const { user, logout } = useAuth();
  const [match, setMatch] = useState(null);
  const [activeTab, setActiveTab] = useState('feed');
  const [showAuth, setShowAuth] = useState(false);

  const { balls, latestBall, chatMessages, leaderboard, inningsSummary, status } =
    useMatchSocket('demo');

  useEffect(() => {
    apiRequest('/api/matches')
      .then((d) => {
        const demo = (d.matches || []).find((m) => m.matchId === 'demo') || d.matches?.[0];
        if (demo) setMatch(demo);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-20 md:pb-8">
      <header className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur border-b border-slate-800">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-extrabold tracking-tight text-white">Krikbuzz Live</span>
          </div>
          {user ? (
            <div className="flex items-center gap-3 text-xs">
              <span className="text-slate-300 flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-emerald-400" />
                {user.name}
              </span>
              <button
                type="button"
                onClick={logout}
                className="text-slate-400 hover:text-white flex items-center gap-1"
              >
                <LogOut className="w-3.5 h-3.5" />
                Logout
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowAuth(true)}
              className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold hover:bg-emerald-400"
            >
              Log In / Sign Up
            </button>
          )}
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-4 space-y-4">
        <Scoreboard match={match} latestBall={latestBall} status={status} recentBalls={balls} />

        {inningsSummary && inningsSummary.length > 0 && (
          <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4">
            <h3 className="text-sm font-bold text-amber-300 mb-1">Innings Highlights</h3>
            <ul className="list-disc list-inside text-xs text-amber-100 space-y-1">
              {inningsSummary.map((h, i) => (
                <li key={i}>{h}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Mobile Tabs */}
        <div className="grid grid-cols-4 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 md:hidden">
          {[
            ['feed', 'Feed'],
            ['predict', 'Predict'],
            ['chat', 'Chat'],
            ['ask', 'Ask AI'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`py-2 rounded-lg text-xs font-semibold ${
                activeTab === key ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Desktop 2-column / Mobile tabbed layout */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className={`md:col-span-2 space-y-4 ${activeTab !== 'feed' ? 'hidden md:block' : ''}`}>
            <BallFeed balls={balls} />
          </div>

          <div className="space-y-4">
            <div className={activeTab !== 'predict' ? 'hidden md:block' : 'space-y-4'}>
              <PredictionCard matchId="demo" latestBall={latestBall} user={user} />
              <div className="mt-4">
                <Leaderboard leaderboard={leaderboard} />
              </div>
            </div>

            <div className={activeTab !== 'chat' ? 'hidden md:block' : ''}>
              <FanChat matchId="demo" messages={chatMessages} user={user} />
            </div>

            <div className={activeTab !== 'ask' ? 'hidden md:block' : ''}>
              <AskMatch matchId="demo" />
            </div>
          </div>
        </div>
      </main>

      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MatchCentre />
    </AuthProvider>
  );
}
