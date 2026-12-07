import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Workout = {
  title: string;
  reason: string;
};



export default function Workouts() {

  const [workout, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    getJson<{ suggestions: Workout[] }>('/api/workouts/suggestions/mona@example.com')
      .then(({ suggestions: results }) => {
        if (!cancelled) setWorkouts(results);
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          const message = cause instanceof Error ? cause.message : 'Unknown error';
          setError(`Unable to load workout suggestions: ${message}`);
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
        <h2 className="h4">Workout Suggestions</h2>
        <p>Workout suggestions.</p>
        {loading ? (
          <p role="status">Loading workout suggestions...</p>
        ) : error ? (
          <p role="alert">{error}</p>
        ) : workout.length === 0 ? (
          <p>No workout suggestions.</p>
        ) : (
          workout.map((item, index) => (
            <p key={`${item.title}-${index}`}>
              Title: {item.title} Reason: {item.reason}
            </p>
          ))
        )}
      </div>
    </section>
  );
}
