import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { ArrowLeft, Plus, Loader2 } from 'lucide-react';

export default function CreateEvent() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { data: dj, error: djError } = await supabase
        .from('djs')
        .select('id')
        .eq('user_id', user!.id)
        .maybeSingle();

      if (djError || !dj) {
        setError('DJ profile not found. Please sign up again.');
        setLoading(false);
        return;
      }

      const { data: event, error: eventError } = await supabase
        .from('events')
        .insert({ dj_id: dj.id, name: name.trim(), venue: venue.trim() })
        .select('id')
        .single();

      if (eventError) throw eventError;
      navigate(`/qr/${event.id}`);
    } catch (err: any) {
      setError(err.message || 'Failed to create event');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen px-6 py-8">
      <div className="max-w-md mx-auto">
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 text-spynq-muted hover:text-white transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="text-sm">Back</span>
        </button>

        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">Create Event</h1>
          <p className="text-spynq-muted text-sm mt-1">
            Set up a new event to start taking requests
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-spynq-light mb-2">
              Event Name
            </label>
            <input
              type="text"
              placeholder="e.g. Friday Night Vibes"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-spynq-light mb-2">
              Venue
            </label>
            <input
              type="text"
              placeholder="e.g. Club Neon"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="input-field"
              required
            />
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-red-300 text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !name.trim() || !venue.trim()}
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <Plus className="w-5 h-5" />
                Create Event
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
