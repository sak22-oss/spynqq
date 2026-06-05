import { useParams, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { ArrowLeft, Users, Music, CheckCircle2, Trophy, Loader2 } from 'lucide-react';

interface RequestData {
  id: string;
  guest_name: string;
  song_text: string;
  status: string;
  created_at: string;
}

interface EventData {
  name: string;
  venue: string;
  status: string;
  created_at: string;
}

export default function Recap() {
  const { id: eventId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [event, setEvent] = useState<EventData | null>(null);
  const [requests, setRequests] = useState<RequestData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!eventId) return;

    const fetchData = async () => {
      const [eventRes, requestsRes] = await Promise.all([
        supabase.from('events').select('name, venue, status, created_at').eq('id', eventId!).maybeSingle(),
        supabase.from('requests').select('*').eq('event_id', eventId!).order('created_at', { ascending: true }),
      ]);

      if (eventRes.data) setEvent(eventRes.data);
      if (requestsRes.data) setRequests(requestsRes.data);
      setLoading(false);
    };

    fetchData();
  }, [eventId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-spynq-primary animate-spin" />
      </div>
    );
  }

  const uniqueGuests = new Set(requests.map((r) => r.guest_name)).size;
  const approved = requests.filter((r) => r.status === 'approved');

  const songCounts: Record<string, { song: string; count: number }> = {};
  for (const r of requests) {
    const key = r.song_text.toLowerCase().trim();
    if (!songCounts[key]) songCounts[key] = { song: r.song_text, count: 0 };
    songCounts[key].count++;
  }
  const topSongs = Object.values(songCounts)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const stats = [
    { label: 'Total Guests', value: uniqueGuests, icon: Users, color: 'text-spynq-primary' },
    { label: 'Total Requests', value: requests.length, icon: Music, color: 'text-spynq-accent' },
    { label: 'Approved', value: approved.length, icon: CheckCircle2, color: 'text-green-400' },
  ];

  return (
    <div className="min-h-screen px-6 py-8">
      <div className="max-w-md mx-auto">
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 text-spynq-muted hover:text-white transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="text-sm">Dashboard</span>
        </button>

        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">Event Recap</h1>
          <p className="text-spynq-muted text-sm mt-1">
            {event?.name}{event?.venue ? ` at ${event.venue}` : ''}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-8">
          {stats.map((stat) => (
            <div key={stat.label} className="card flex flex-col items-center py-5">
              <stat.icon className={`w-6 h-6 ${stat.color} mb-2`} />
              <span className="text-2xl font-bold text-white">{stat.value}</span>
              <span className="text-spynq-muted text-xs mt-1">{stat.label}</span>
            </div>
          ))}
        </div>

        {topSongs.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-4">
              <Trophy className="w-5 h-5 text-spynq-accent" />
              <h2 className="text-sm font-semibold text-spynq-accent uppercase tracking-wider">
                Top Songs
              </h2>
            </div>
            <div className="space-y-2">
              {topSongs.map((song, i) => (
                <div key={i} className="card flex items-center gap-3">
                  <span className="text-spynq-accent font-bold text-lg w-6 text-center">
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-white truncate">{song.song}</p>
                    <p className="text-spynq-muted text-xs">
                      {song.count} request{song.count !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {approved.length > 0 && (
          <div className="mb-8">
            <h2 className="text-sm font-semibold text-green-400 uppercase tracking-wider mb-4">
              Approved Songs
            </h2>
            <div className="space-y-2">
              {approved.map((req) => (
                <div key={req.id} className="card">
                  <p className="font-medium text-white truncate">{req.song_text}</p>
                  <p className="text-spynq-muted text-sm mt-0.5">{req.guest_name}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <button
          onClick={() => navigate('/dashboard')}
          className="btn-primary w-full"
        >
          Back to Dashboard
        </button>
      </div>
    </div>
  );
}
