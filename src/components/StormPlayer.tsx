import { useRef, useState } from "react";
import "./stormPlayer.css";

export default function StormPlayer({ url }: { url: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState(false);
  const progress = duration > 0 ? time / duration : 0;
  async function toggle() {
    const el = audio.current;
    if (!el) return;
    if (!el.paused) el.pause();
    else { try { setError(false); await el.play(); } catch { setError(true); } }
  }
  return <section className="storm-player" aria-label="Song of Storms">
    <svg className="storm-symbol" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="44" fill="#182238" stroke="currentColor" strokeWidth="3" />
      <g fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M26 32 C25 20 73 18 76 32 C79 44 31 48 31 35 C31 27 60 26 62 34 C63 39 48 40 43 36" />
        <path d="M27 46 C40 56 74 42 70 53 C66 63 36 58 38 66 C40 72 61 66 57 74 L48 82" />
      </g>
    </svg>
    <p>Ein kleiner Sturm, für dich.</p>
    <audio ref={audio} src={url} preload="metadata" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} onTimeUpdate={e => setTime(e.currentTarget.currentTime)} onLoadedMetadata={e => setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)} onError={() => setError(true)} />
    <div className="storm-wave" aria-hidden="true">{Array.from({length: 48}, (_, i) => <span key={i} style={{height: `${7 + Math.abs(Math.sin(i*1.72)*Math.cos(i*.19))*33}px`, opacity: i/48 <= progress ? 1 : .35}} />)}</div>
    <button type="button" className="storm-play" onClick={toggle} aria-label={playing ? "Pause" : "Abspielen"}>{playing ? "II" : "▶"}</button>
    {error && <p role="alert">Audio konnte nicht abgespielt werden. Bitte versuche es erneut.</p>}
  </section>;
}
