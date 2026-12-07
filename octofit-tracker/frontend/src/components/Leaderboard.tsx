import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type LeaderboardItem = {
  teamName: string;
  totalPoints: number;
  rank: number;
};



export default function Leaderboard() {

  const [leaderboard, setLeaderboard] = useState<LeaderboardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    getJson<{ leaderboard: LeaderboardItem[] }>('/api/leaderboard')
      .then(({ leaderboard: results }) => {
        if (!cancelled) setLeaderboard(results);
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          const message = cause instanceof Error ? cause.message : 'Unknown error';
          setError(`Unable to load leaderboard: ${message}`);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Leaderboard</h2>
        <p>Track leaderboard.</p>
        {loading ? (
          <p role="status">Loading leaderboard...</p>
        ) : error ? (
          <p role="alert">{error}</p>
        ) : leaderboard.length === 0 ? (
          <p>No leaderboard rankings or scores.</p>
        ) : (
          leaderboard.map((item, index) => (
            <p key={`${item.teamName}-${index}`}>
              Rank: {item.rank} Team Name: {item.teamName} Total Points: {item.totalPoints} 
            </p>
          ))
        )}
      </div>
    </section>
  );

}
