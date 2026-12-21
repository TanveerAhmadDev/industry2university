'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, Square } from 'lucide-react';
import { cn } from '@/lib/utils';

/*
 * Voice-to-text using the browser's built-in Web Speech API (no libraries, no backend).
 * Supported in Chrome, Edge and Safari. Firefox has no SpeechRecognition, so the
 * control explains that instead of rendering a dead button.
 */

// Minimal typings: TypeScript's DOM lib does not ship SpeechRecognition.
interface SpeechAlternative { transcript: string }
interface SpeechResult { isFinal: boolean; length: number; [i: number]: SpeechAlternative }
interface SpeechResultEvent { resultIndex: number; results: { length: number; [i: number]: SpeechResult } }
interface SpeechErrorEvent { error: string }
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechResultEvent) => void) | null;
  onerror: ((e: SpeechErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionCtor = new () => Recognition;

function getRecognition(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  if ((navigator as unknown as { brave?: unknown }).brave) return null; // API present but always fails
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export const VOICE_LANGUAGES = [
  { code: 'en-US', label: 'English' },
  { code: 'ur-PK', label: 'اردو (Urdu)' },
] as const;

const ERRORS: Record<string, string> = {
  'not-allowed': 'Microphone access was blocked. Allow it in your browser’s site settings.',
  'service-not-allowed': 'Speech recognition is not allowed in this browser.',
  'audio-capture': 'No microphone was found.',
  // Chrome-based browsers that are not Google Chrome (Brave, Opera, Chromium, Electron
  // app windows such as in-app previews) expose the API but cannot reach Google's speech
  // service, so they fail with "network" even when you are online.
  network: 'This browser can’t reach the speech service. Open the site in Google Chrome or Microsoft Edge (not Brave, Opera or an in-app preview), and check that no VPN or firewall blocks Google.',
  'language-not-supported': 'This browser cannot recognise the selected language.',
};

const join = (a: string, b: string) => (!a ? b : !b ? a : /\s$/.test(a) ? a + b : `${a} ${b}`);

export function VoiceInput({ value, onChange, className }: {
  value: string;
  onChange: (next: string) => void;
  className?: string;
}) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [lang, setLang] = useState<string>(VOICE_LANGUAGES[0].code);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState('');

  const recRef = useRef<Recognition | null>(null);
  const wantRef = useRef(false); // user wants to keep listening (Chrome ends sessions on silence)
  const valueRef = useRef(value);
  valueRef.current = value;

  useEffect(() => { setSupported(!!getRecognition()); }, []);

  const stop = useCallback(() => {
    wantRef.current = false;
    recRef.current?.stop();
  }, []);

  const start = useCallback(() => {
    const Ctor = getRecognition();
    if (!Ctor) return;
    setError('');
    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = (e) => {
      let finalText = '';
      let pending = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else pending += r[0].transcript;
      }
      if (finalText.trim()) onChange(join(valueRef.current, finalText.trim()));
      setInterim(pending.trim());
    };
    rec.onerror = (e) => {
      if (e.error === 'no-speech' || e.error === 'aborted') return; // harmless; onend restarts
      wantRef.current = false;
      setError(ERRORS[e.error] || 'Voice input stopped unexpectedly. Try again.');
    };
    rec.onend = () => {
      setInterim('');
      if (wantRef.current) {
        try { rec.start(); return; } catch { /* fall through and stop */ }
      }
      wantRef.current = false;
      setListening(false);
      recRef.current = null;
    };

    recRef.current = rec;
    wantRef.current = true;
    try {
      rec.start();
      setListening(true);
    } catch {
      wantRef.current = false;
      setError('Could not start the microphone.');
    }
  }, [lang, onChange]);

  // Switching language mid-dictation restarts recognition in the new language.
  const [restart, setRestart] = useState(false);
  const changeLang = (code: string) => {
    if (code === lang) return;
    setLang(code);
    if (listening) { setRestart(true); wantRef.current = false; recRef.current?.abort(); }
  };
  useEffect(() => {
    if (restart && !listening) { setRestart(false); start(); }
  }, [restart, listening, start]);

  useEffect(() => () => { wantRef.current = false; recRef.current?.abort(); }, []);

  if (supported === null) return null;
  if (!supported) {
    return <p className={cn('text-[13px] text-faint', className)}>Voice input isn’t available in this browser. Try Chrome, Edge or Safari.</p>;
  }

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={listening ? stop : start} aria-pressed={listening}
          className={cn(
            'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium transition-all',
            listening ? 'bg-danger text-white' : 'border border-line bg-surface text-ink hover:bg-subtle',
          )}>
          {listening
            ? <><Square className="h-3.5 w-3.5 fill-current" /> Stop</>
            : <><Mic className="h-3.5 w-3.5" /> Speak</>}
        </button>

        <div role="radiogroup" aria-label="Dictation language" className="inline-flex rounded-lg border border-line bg-surface p-0.5">
          {VOICE_LANGUAGES.map((l) => (
            <button key={l.code} type="button" role="radio" aria-checked={lang === l.code} onClick={() => changeLang(l.code)}
              className={cn('h-7 rounded-md px-2.5 text-[13px] transition-colors',
                lang === l.code ? 'bg-subtle font-medium text-ink' : 'text-muted hover:text-ink')}>
              {l.label}
            </button>
          ))}
        </div>

        {listening && (
          <span className="inline-flex items-center gap-1.5 text-[13px] text-muted" aria-live="polite">
            <span className="h-2 w-2 animate-pulse rounded-full bg-danger" /> Listening…
          </span>
        )}
      </div>

      {interim && <p dir="auto" className="text-[13px] italic text-muted">{interim}</p>}
      {error && <p role="alert" className="text-[13px] text-danger">{error}</p>}
    </div>
  );
}
