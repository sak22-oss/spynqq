import { useParams, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { ArrowLeft, Check, X, QrCode, StopCircle, Loader2, Music } from 'lucide-react';

interface Request {
  id: string;
  guest_name: string;
  song_text: string;
  status: string;
  created_at: string;
}

export default function DJQueue() {
  const { id: eventId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [requests, setRequests] = useState<Request[]>([]);
  const [event, setEvent] = useState<{ name: string; venue: string; status: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchRequests = async () => {
    const { data } = await supabase
      .from('requests')
      .select('*')
      .eq('event_id', eventId!)
      .order('created_at', { ascending: true });
    if (data) setRequests(data);
  };

  const fetchEvent = async () => {
    const { data } = await supabase
      .from('events')
      .select('name, venue, status')
      .eq('id', eventId!)
      .maybeSingle();
    if (data) setEvent(data);
  };

  useEffect(() => {
    if (!eventId) return;
    Promise.all([fetchRequests(), fetchEvent()]).finally(() => setLoading(false));

    const channel = supabase
      .channel(`requests-${eventId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'requests',
          filter: `event_id=eq.${eventId}`,
        },
        (payload) => {
          setRequests((prev) => {
            if (prev.some((r) => r.id === payload.new.id)) return prev;
            return [...prev, payload.new as Request].sort(
              (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
            );
          });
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
          setRequests((prev) =>
            prev.map((r) => (r.id === payload.new.id ? (payload.new as Request) : r))
          );
        }
      )
      .subscribe();

    const eventChannel = supabase
      .channel(`event-${eventId}`)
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
  }, [eventId]);

  const handleAction = async (requestId: string, status: 'approved' | 'rejected') => {
    setActionLoading(requestId);
    try {
      const { error } = await supabase
        .from('requests')
        .update({ status })
        .eq('id', requestId);
      if (error) throw error;
      setRequests((prev) =>
        prev.map((r) => (r.id === requestId ? { ...r, status } : r))
      );
    } catch {
      // optimistic update failed, will sync via realtime
    } finally {
      setActionLoading(null);
    }
  };

  const handleEndEvent = async () => {
    if (!confirm('End this event? Guests will no longer be able to submit requests.')) return;
    try {
      const { error } = await supabase
        .from('events')
        .update({ status: 'ended' })
        .eq('id', eventId!);
      if (error) throw error;
      navigate(`/recap/${eventId}`);
    } catch {
      // will sync via realtime
    }
  };

  const pending = requests.filter((r) => r.status === 'pending');
  const approved = requests.filter((r) => r.status === 'approved');
  const rejected = requests.filter((r) => r.status === 'rejected');

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-spynq-primary animate-spin" />
      </div>
    );
  }

  const isEnded = event?.status === 'ended';

  return (
    <div className="min-h-screen px-6 py-8 pb-32">
      <div className="max-w-lg mx-auto">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2 text-spynq-muted hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="text-sm">Back</span>
          </button>
          <button
            onClick={() => navigate(`/qr/${eventId}`)}
            className="flex items-center gap-2 text-spynq-muted hover:text-white transition-colors"
          >
            <QrCode className="w-4 h-4" />
            <span className="text-sm">QR</span>
          </button>
        </div>

        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white">
            {event?.name || 'Queue'}
          </h1>
          <div className="flex items-center gap-3 mt-1">
            {event?.venue && (
              <span className="text-spynq-muted text-sm">{event.venue}</span>
            )}
            {!isEnded ? (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-green-400 bg-green-400/10 px-2 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                LIVE
              </span>
            ) : (
              <span className="text-xs font-medium text-spynq-muted bg-spynq-card px-2 py-0.5 rounded-full">
                ENDED
              </span>
            )}
          </div>
        </div>

        {pending.length === 0 && !isEnded && (
          <div className="card flex flex-col items-center py-12 text-center">
            <Music className="w-12 h-12 text-spynq-muted mb-3" />
            <p className="text-spynq-muted text-sm">No requests yet</p>
            <p className="text-spynq-muted/60 text-xs mt-1">
              Share the QR code with your guests
            </p>
          </div>
        )}

        {pending.length > 0 && (
          <div className="space-y-3 mb-8">
            <h2 className="text-sm font-semibold text-spynq-accent uppercase tracking-wider">
              Pending ({pending.length})
            </h2>
            {pending.map((req) => (
              <div key={req.id} className="card animate-in">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-white truncate">
                      {req.song_text}
                    </p>
                    <p className="text-spynq-muted text-sm mt-0.5">
                      {req.guest_name}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleAction(req.id, 'approved')}
                      disabled={actionLoading === req.id}
                      className="w-10 h-10 rounded-xl bg-green-500/15 border border-green-500/30
                                 flex items-center justify-center text-green-400
                                 hover:bg-green-500/25 transition-colors disabled:opacity-50"
                    >
                      {actionLoading === req.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Check className="w-5 h-5" />
                      )}
                    </button>
                    <button
                      onClick={() => handleAction(req.id, 'rejected')}
                      disabled={actionLoading === req.id}
                      className="w-10 h-10 rounded-xl bg-red-500/15 border border-red-500/30
                                 flex items-center justify-center text-red-400
                                 hover:bg-red-500/25 transition-colors disabled:opacity-50"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {approved.length > 0 && (
          <div className="space-y-3 mb-8">
            <h2 className="text-sm font-semibold text-green-400 uppercase tracking-wider">
              Approved ({approved.length})
            </h2>
            {approved.map((req) => (
              <div key={req.id} className="card opacity-60">
                <p className="font-medium text-white truncate">{req.song_text}</p>
                <p className="text-spynq-muted text-sm mt-0.5">{req.guest_name}</p>
              </div>
            ))}
          </div>
        )}

        {rejected.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-red-400/60 uppercase tracking-wider">
              Rejected ({rejected.length})
            </h2>
            {rejected.map((req) => (
              <div key={req.id} className="card opacity-30">
                <p className="font-medium text-white truncate line-through">{req.song_text}</p>
                <p className="text-spynq-muted text-sm mt-0.5">{req.guest_name}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {!isEnded && (
        <div className="fixed bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-spynq-bg via-spynq-bg to-transparent">
          <div className="max-w-lg mx-auto">
            <button
              onClick={handleEndEvent}
              className="w-full py-3 rounded-xl border border-red-500/40 text-red-400
                         font-semibold hover:bg-red-500/10 transition-colors
                         flex items-center justify-center gap-2"
            >
              <StopCircle className="w-5 h-5" />
              End Event
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
