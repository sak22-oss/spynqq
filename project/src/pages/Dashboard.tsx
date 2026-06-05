import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { Plus, Radio, QrCode, BarChart3, LogOut, Loader2, Music } from 'lucide-react';

interface EventData {
  id: string;
  name: string;
  venue: string;
  status: string;
  created_at: string;
}

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [events, setEvents] = useState<EventData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEvents = async () => {
      const { data: dj } = await supabase
        .from('djs')
        .select('id')
        .eq('user_id', user!.id)
        .maybeSingle();

      if (!dj) {
        setLoading(false);
        return;
      }

      const { data } = await supabase
        .from('events')
        .select('*')
        .eq('dj_id', dj.id)
        .order('created_at', { ascending: false });

      if (data) setEvents(data);
      setLoading(false);
    };

    fetchEvents();
  }, [user]);

  const handleSignOut = async () => {
    await signOut();
  };

  const active = events.filter((e) => e.status === 'active');
  const ended = events.filter((e) => e.status === 'ended');

  return (
    <div className="min-h-screen px-6 py-8">
      <div className="max-w-md mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold">
              <span className="text-white">spyn</span>
              <span className="text-spynq-primary">Q</span>
            </h1>
            <p className="text-spynq-muted text-sm mt-0.5">{user?.email}</p>
          </div>
          <button
            onClick={handleSignOut}
            className="flex items-center gap-2 text-spynq-muted hover:text-white transition-colors text-sm"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>

        <button
          onClick={() => navigate('/create-event')}
          className="btn-primary w-full flex items-center justify-center gap-2 mb-8"
        >
          <Plus className="w-5 h-5" />
          Create New Event
        </button>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 text-spynq-primary animate-spin" />
          </div>
        ) : events.length === 0 ? (
          <div className="card flex flex-col items-center py-12 text-center">
            <Music className="w-12 h-12 text-spynq-muted mb-3" />
            <p className="text-spynq-muted text-sm">No events yet</p>
            <p className="text-spynq-muted/60 text-xs mt-1">
              Create your first event to start taking requests
            </p>
          </div>
        ) : (
          <>
            {active.length > 0 && (
              <div className="mb-8">
                <h2 className="text-sm font-semibold text-green-400 uppercase tracking-wider mb-3">
                  Active Events
                </h2>
                <div className="space-y-3">
                  {active.map((ev) => (
                    <div key={ev.id} className="card">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-white truncate">
                            {ev.name}
                          </p>
                          <p className="text-spynq-muted text-sm">{ev.venue}</p>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-green-400 bg-green-400/10 px-2 py-0.5 rounded-full shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                          LIVE
                        </span>
                      </div>
                      <div className="flex gap-2 mt-3">
                        <button
                          onClick={() => navigate(`/queue/${ev.id}`)}
                          className="flex-1 btn-ghost !py-2 !px-3 text-sm flex items-center justify-center gap-1.5"
                        >
                          <Radio className="w-4 h-4" />
                          Queue
                        </button>
                        <button
                          onClick={() => navigate(`/qr/${ev.id}`)}
                          className="flex-1 btn-ghost !py-2 !px-3 text-sm flex items-center justify-center gap-1.5"
                        >
                          <QrCode className="w-4 h-4" />
                          QR Code
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {ended.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold text-spynq-muted uppercase tracking-wider mb-3">
                  Past Events
                </h2>
                <div className="space-y-3">
                  {ended.map((ev) => (
                    <div key={ev.id} className="card opacity-60">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-white truncate">
                            {ev.name}
                          </p>
                          <p className="text-spynq-muted text-sm">{ev.venue}</p>
                        </div>
                        <button
                          onClick={() => navigate(`/recap/${ev.id}`)}
                          className="flex items-center gap-1.5 text-spynq-accent text-sm hover:text-white transition-colors shrink-0"
                        >
                          <BarChart3 className="w-4 h-4" />
                          Recap
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
