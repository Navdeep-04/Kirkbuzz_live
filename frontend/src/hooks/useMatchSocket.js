import { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../api/client';

export function useMatchSocket(matchId = 'demo') {
  const [balls, setBalls] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [inningsSummary, setInningsSummary] = useState(null);
  const [status, setStatus] = useState('connecting'); // connecting | live | reconnecting
  const lastSeqRef = useRef(0);
  const wsRef = useRef(null);

  useEffect(() => {
    let active = true;
    let reconnectTimer = null;

    // Load initial chat & leaderboard
    apiRequest(`/api/matches/${matchId}/chat`)
      .then((d) => active && setChatMessages(d.messages || []))
      .catch(() => {});
    apiRequest(`/api/matches/${matchId}/leaderboard`)
      .then((d) => active && setLeaderboard(d.leaderboard || []))
      .catch(() => {});

    function connect() {
      if (!active) return;
      const apiBase = import.meta.env.VITE_API_BASE;
      const wsUrl = apiBase
        ? `${apiBase.replace(/^http/, 'ws')}/ws?matchId=${matchId}&since=${lastSeqRef.current}`
        : `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws?matchId=${matchId}&since=${lastSeqRef.current}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (active) setStatus('live');
      };

      ws.onmessage = (event) => {
        if (!active) return;
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'ball' && data.ball) {
            const incoming = data.ball;
            if (incoming.seq > lastSeqRef.current) {
              lastSeqRef.current = incoming.seq;
            }
            setBalls((prev) => {
              if (prev.some((b) => b.seq === incoming.seq)) return prev;
              return [incoming, ...prev].slice(0, 120);
            });
          } else if (data.type === 'commentary') {
            setBalls((prev) =>
              prev.map((b) => (b.seq === data.seq ? { ...b, commentary: data.commentary } : b))
            );
          } else if (data.type === 'chat' && data.message) {
            setChatMessages((prev) => [...prev, data.message].slice(-60));
          } else if (data.type === 'leaderboard' && data.leaderboard) {
            setLeaderboard(data.leaderboard);
          } else if (data.type === 'innings_summary') {
            setInningsSummary(data.highlights || []);
          }
        } catch {
          // ignore malformed WS frame
        }
      };

      ws.onclose = () => {
        if (!active) return;
        setStatus('reconnecting');
        reconnectTimer = setTimeout(connect, 2000);
      };

      ws.onerror = () => {
        ws.close();
      };
    }

    connect();

    return () => {
      active = false;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (wsRef.current) wsRef.current.close();
    };
  }, [matchId]);

  return {
    balls,
    latestBall: balls[0] || null,
    chatMessages,
    leaderboard,
    setLeaderboard,
    inningsSummary,
    status,
  };
}
