import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Activity = {
  type: string;
  minutes: number;
  points: number;
};

export default function Activities() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    getJson<{ activities: Activity[] }>('/api/activities')
      .then(({ activities: results }) => {
        if (!cancelled) setActivities(results);
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          const message = cause instanceof Error ? cause.message : 'Unknown error';
          setError(`Unable to load activities: ${message}`);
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
        <h2 className="h4">Activities</h2>
        <p>Track student activity minutes and points.</p>
        {loading ? (
          <p role="status">Loading activities...</p>
        ) : error ? (
          <p role="alert">{error}</p>
        ) : activities.length === 0 ? (
          <p>No activities yet.</p>
        ) : (
          activities.map((activity, index) => (
            <p key={`${activity.type}-${index}`}>
              type: {activity.type} minutes: {activity.minutes} points: {activity.points}
            </p>
          ))
        )}
      </div>
    </section>
  );
}
