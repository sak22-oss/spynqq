import { useParams, useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowLeft, Copy, Radio, Check } from 'lucide-react';
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export default function QRScreen() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const [event, setEvent] = useState<{ name: string; venue: string } | null>(null);

  const guestUrl = `${window.location.origin}/event/${id}`;

  useEffect(() => {
    const fetchEvent = async () => {
      const { data } = await supabase
        .from('events')
        .select('name, venue')
        .eq('id', id!)
        .maybeSingle();
      if (data) setEvent(data);
    };
    fetchEvent();
  }, [id]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(guestUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const input = document.createElement('input');
      input.value = guestUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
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

        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-white">
            {event?.name || 'Your Event'}
          </h1>
          {event?.venue && (
            <p className="text-spynq-muted text-sm mt-1">{event.venue}</p>
          )}
        </div>

        <div className="card flex flex-col items-center py-8">
          <div className="bg-white rounded-2xl p-4 mb-6">
            <QRCodeSVG value={guestUrl} size={200} />
          </div>

          <p className="text-spynq-muted text-sm mb-4">
            Scan to request a song
          </p>

          <div className="w-full bg-spynq-dark rounded-xl px-4 py-3 flex items-center gap-3 mb-4">
            <span className="text-spynq-light text-xs truncate flex-1">
              {guestUrl}
            </span>
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 text-spynq-primary text-sm font-medium hover:text-spynq-accent transition-colors shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copy
                </>
              )}
            </button>
          </div>
        </div>

        <button
          onClick={() => navigate(`/queue/${id}`)}
          className="btn-accent w-full flex items-center justify-center gap-2 mt-6"
        >
          <Radio className="w-5 h-5" />
          Open Queue
        </button>
      </div>
    </div>
  );
}
