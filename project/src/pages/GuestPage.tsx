import { useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Music, Send, Loader2, CheckCircle2, XCircle, Clock } from 'lucide-react';

interface EventData {
  id: string;
  name: string;
  venue: string;
  status: string;
}

interface RequestData {
  id: string;
  guest_name: string;
  song_text: string;
  status: string;
  created_at: string;
}

const GUEST_ID_KEY = 'spynq_guest_id';

function getOrCreateGuestId(): string {
  let id = localStorage.getItem(GUEST_ID_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(GUEST_ID_KEY, id);
  }
  return id;
}

export default function GuestPage() {
  const { id: eventId } = useParams<{ id: string }>();
  const [event, setEvent] = useState<EventData | null>(null);
  const [myRequests, setMyRequests] = useState<RequestData[]>([]);
  const [guestName, setGuestName] = useState('');
  const [songText, setSongText] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [rateLimited, setRateLimited] = useState(false);
  const guestId = getOrCreateGuestId();

  const fetchEvent = async () => {
    const { data } = await supabase
      .from('events')
      .select('*')
      .eq('id', eventId!)
      .maybeSingle();
    if (data) setEvent(data);
  };

  const fetchMyRequests = async () => {
    const { data } = await supabase
      .from('requests')
      .select('*')
      .eq('event_id', eventId!)
      .eq('guest_id', guestId)
      .order('created_at', { ascending: false });
    if (data) setMyRequests(data);
  };

  useEffect(() => {
    if (!eventId) return;

    Promise.all([fetchEvent(), fetchMyRequests()]).finally(() => setLoading(false));

    const channel = supabase
      .channel(`guest-requests-${eventId}-${guestId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'requests',
          filter: `event_id=eq.${eventId}`,
        },
        (payload) => {
          if ((payload.new as any).guest_id === guestId) {
            setMyRequests((prev) => {
              if (prev.some((r) => r.id === payload.new.id)) return prev;
              return [payload.new as RequestData, ...prev];
            });
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'requests',
          filter: `event_id=eq.${eventId}`,
        },
        (payload) => {
          if ((payload.new as any).guest_id === guestId) {
            setMyRequests((prev) =>
              prev.map((r) => (r.id === payload.new.id ? (payload.new as RequestData) : r))
            );
          }
        }
      )
      .subscribe();

    const eventChannel = supabase
      .channel(`guest-event-${eventId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'events',
          filter: `id=eq.${eventId}`,
        },
        (payload) => {
          if (payload.new) {
            setEvent((prev) => prev ? { ...prev, status: payload.new.status } : null);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      supabase.removeChannel(eventChannel);
    };
  }, [eventId, guestId]);

  const checkRateLimit = (): boolean => {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recent = myRequests.filter(
      (r) => new Date(r.created_at) > oneHourAgo
    );
    if (recent.length >= 5) {
      setRateLimited(true);
      return false;
    }
    setRateLimited(false);
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim() || !songText.trim()) return;
    if (!checkRateLimit()) return;

    setSubmitting(true);
    setError('');

    try {
      const { error: insertError } = await supabase.from('requests').insert({
        event_id: eventId,
        guest_name: guestName.trim(),
        song_text: songText.trim(),
        guest_id: guestId,
      });
      if (insertError) throw insertError;
      setSongText('');
    } catch (err: any) {
      setError(err.message || 'Failed to submit request');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-spynq-primary animate-spin" />
      </div>
    );
  }

  if (!event || event.status === 'ended') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center">
        <Music className="w-12 h-12 text-spynq-muted mb-4" />
        <h1 className="text-xl font-bold text-white mb-2">Event Ended</h1>
        <p className="text-spynq-muted text-sm">
          This event is no longer accepting requests.
        </p>
      </div>
    );
  }

  const statusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle2 className="w-4 h-4 text-green-400" />;
      case 'rejected':
        return <XCircle className="w-4 h-4 text-red-400" />;
      default:
        return <Clock className="w-4 h-4 text-spynq-accent" />;
    }
  };

  const statusLabel = (status: string) => {
    switch (status) {
      case 'approved':
        return <span className="text-green-400 text-xs font-medium">Approved</span>;
      case 'rejected':
        return <span className="text-red-400 text-xs font-medium">Rejected</span>;
      default:
        return <span className="text-spynq-accent text-xs font-medium">Pending</span>;
    }
  };

  return (
    <div className="min-h-screen px-6 py-8">
      <div className="max-w-md mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-white">{event.name}</h1>
          {event.venue && (
            <p className="text-spynq-muted text-sm mt-1">{event.venue}</p>
          )}
          <div className="mt-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-green-400 bg-green-400/10 px-2 py-0.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
              LIVE
            </span>
          </div>
        </div>

        {myRequests.length > 0 && (
          <div className="space-y-3 mb-6">
            {myRequests.map((req) => (
              <div key={req.id} className="card">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium text-white truncate flex-1">
                    {req.song_text}
                  </p>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {statusIcon(req.status)}
                    {statusLabel(req.status)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {rateLimited && (
          <div className="bg-spynq-accent/10 border border-spynq-accent/30 rounded-xl px-4 py-3 text-spynq-accent text-sm mb-4">
            You've reached the limit of 5 requests per hour. Please wait before submitting more.
          </div>
        )}

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-red-300 text-sm mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {!guestName && (
            <div>
              <input
                type="text"
                placeholder="Your name"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className="input-field"
                required
              />
            </div>
          )}
          <div className="flex gap-3">
            <input
              type="text"
              placeholder="Song request..."
              value={songText}
              onChange={(e) => setSongText(e.target.value)}
              className="input-field flex-1"
              required
              disabled={!guestName}
            />
            <button
              type="submit"
              disabled={submitting || !songText.trim() || !guestName.trim()}
              className="btn-primary shrink-0 flex items-center justify-center w-12 h-12 !p-0 !rounded-xl"
            >
              {submitting ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
