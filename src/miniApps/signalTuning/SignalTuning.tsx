import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import voucher from "../../assets/decorations/synthesizer_museum.png";
import "./signalTuning.css";

type Code = [number, number, number];
const TARGET: Code = [6, 12, 25];
const INITIAL: Code = [18, 3, 10];
const STORAGE_KEY = "flychristmas-2026-signal-tuning-unlocked";
const HINTS = [
  "Die Sprache des Signals besteht aus mehr als Zahlen.",
  "Der Schlüssel liegt irgendwo zwischen A und Z.",
  "Manchmal braucht es nur drei Buchstaben, um aus zwei Menschen ein Wir zu machen.",
];

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function isCorrect(code: Code) {
  return code.every((value, index) => value === TARGET[index]);
}

function readCode(): Code {
  try {
    if (localStorage.getItem(STORAGE_KEY) === "yes") return [...TARGET];
  } catch {
    // The puzzle also works when local storage is unavailable.
  }
  return [...INITIAL];
}

// A deterministic pseudo-random sequence keeps the interference stable
// while a setting is held, and changes the picture on every new setting.
function randomGenerator(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function SignalDisplay({ code }: { code: Code }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sourceRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const source = new Image();
    source.onload = () => {
      if (!active) return;
      sourceRef.current = source;
      setLoaded(true);
    };
    source.onerror = () => { if (active) setFailed(true); };
    source.src = voucher;
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const source = sourceRef.current;
    if (!loaded || !canvas || !source || isCorrect(code)) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const errors = code.map((value, index) => value - TARGET[index]);
    const distance = errors.reduce((sum, error) => sum + Math.abs(error), 0);
    const interference = Math.min(1, Math.sqrt(distance / 48));
    const random = randomGenerator(code[0] * 1000003 + code[1] * 1009 + code[2] * 71);

    // First reduce the resolution, then shift and scramble horizontal bands.
    const buffer = document.createElement("canvas");
    buffer.width = Math.round(13 + 36 * (1 - interference));
    buffer.height = Math.round(buffer.width * height / width);
    const b = buffer.getContext("2d");
    if (!b) return;
    b.drawImage(source, 0, 0, buffer.width, buffer.height);

    ctx.fillStyle = "#10152d";
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = false;
    const bands = 24;
    for (let i = 0; i < bands; i += 1) {
      const y = Math.floor(i * height / bands);
      const next = Math.floor((i + 1) * height / bands);
      const bandHeight = next - y;
      const sourceY = Math.floor(i * buffer.height / bands);
      const sourceHeight = Math.max(1, Math.floor((i + 1) * buffer.height / bands) - sourceY);
      const shift = Math.round((random() - 0.5) * width * (0.25 + 0.65 * interference)
        + Math.sin(i * 0.7 + code[0]) * errors[0] * 1.4);
      const wrapped = ((shift % width) + width) % width;
      const hue = 18 * errors[1] + Math.sin(i + code[2]) * 28;
      ctx.filter = `hue-rotate(${hue}deg) saturate(${1 + interference})`;
      ctx.drawImage(buffer, 0, sourceY, buffer.width, sourceHeight, wrapped, y, width, bandHeight);
      ctx.drawImage(buffer, 0, sourceY, buffer.width, sourceHeight, wrapped - width, y, width, bandHeight);
    }
    ctx.filter = "none";

    // Fine scanlines, color dropout and noise imitate an unstable signal.
    for (let y = 0; y < height; y += 4) {
      ctx.fillStyle = `rgba(6, 12, 32, ${0.14 + interference * 0.22})`;
      ctx.fillRect(0, y, width, 1);
    }
    for (let i = 0; i < 110; i += 1) {
      const x = random() * width;
      const y = random() * height;
      ctx.fillStyle = random() > 0.5 ? "#9fb5eb" : "#0c102b";
      ctx.globalAlpha = (0.12 + random() * 0.25) * interference;
      ctx.fillRect(x, y, 4 + random() * 55, 1 + random() * 6);
    }
    ctx.globalAlpha = 1;
  }, [code, loaded]);

  if (isCorrect(code)) {
    return <img className="st-voucher" src={voucher} alt="Synthesizer Museum Berlin – Gutschein für zwei" />;
  }

  return (
    <div className="st-interference">
      <canvas ref={canvasRef} width={480} height={720} role="img" aria-label="Gestörtes, noch nicht entschlüsseltes Bildsignal" />
      {!loaded && <span className="st-loading">{failed ? "Bild konnte nicht geladen werden." : "Signal wird geladen …"}</span>}
    </div>
  );
}

interface KnobProps {
  index: number;
  value: number;
  onChange: (value: number) => void;
}

function Knob({ index, value, onChange }: KnobProps) {
  const label = `Kanal ${index + 1}`;
  const angle = -135 + (value - 1) * 270 / 25;

  function updateFromPointer(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    if (Math.hypot(x, y) < 9) return;
    const degrees = Math.atan2(x, -y) * 180 / Math.PI;
    // The bottom 90° is a dead zone to avoid jumping from 1 to 26.
    if (Math.abs(degrees) > 145) return;
    onChange(clamp(Math.round((degrees + 135) * 25 / 270) + 1, 1, 26));
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const changes: Record<string, number> = {
      ArrowUp: value + 1, ArrowRight: value + 1,
      ArrowDown: value - 1, ArrowLeft: value - 1,
      Home: 1, End: 26, PageUp: value + 5, PageDown: value - 5,
    };
    if (!(event.key in changes)) return;
    event.preventDefault();
    onChange(clamp(changes[event.key], 1, 26));
  }

  return (
    <div className="st-channel">
      <span className="st-channel-label">CH 0{index + 1}</span>
      <div className="st-dial" role="slider" tabIndex={0} aria-label={label}
        aria-valuemin={1} aria-valuemax={26} aria-valuenow={value}
        onKeyDown={onKeyDown}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          updateFromPointer(event);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) updateFromPointer(event);
        }}>
        <svg className="st-ticks" viewBox="0 0 100 100" aria-hidden="true">
          {Array.from({ length: 26 }, (_, i) => (
            <line key={i} x1="50" y1={i % 5 === 0 || i === 25 ? 4 : 7} x2="50" y2="13"
              transform={`rotate(${-135 + i * 270 / 25} 50 50)`}
              className={i + 1 === value ? "st-tick-active" : ""} />
          ))}
        </svg>
        <span className="st-knob" style={{ transform: `rotate(${angle}deg)` }}><span /></span>
        <span className="st-min">1</span><span className="st-max">26</span>
      </div>
      <div className="st-adjust">
        <button type="button" aria-label={`${label} minus`} disabled={value === 1} onClick={() => onChange(value - 1)}>−</button>
        <output aria-label={`${label} Wert`}>{String(value).padStart(2, "0")}</output>
        <button type="button" aria-label={`${label} plus`} disabled={value === 26} onClick={() => onChange(value + 1)}>+</button>
      </div>
    </div>
  );
}

export default function SignalTuning() {
  const [code, setCode] = useState<Code>(readCode);
  const [hintCount, setHintCount] = useState(0);
  const solved = isCorrect(code);

  useEffect(() => {
    if (!solved) return;
    try { localStorage.setItem(STORAGE_KEY, "yes"); } catch { /* optional persistence */ }
  }, [solved]);

  function setChannel(index: number, value: number) {
    setCode((previous) => {
      if (isCorrect(previous) || previous[index] === value) return previous;
      const next: Code = [...previous];
      next[index] = clamp(value, 1, 26);
      return next;
    });
  }

  function reset() {
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* optional persistence */ }
    setHintCount(0);
    setCode([...INITIAL]);
  }

  return (
    <section className="st-game" aria-label="Signal Tuning">
      <div className={`st-screen${solved ? " st-screen--solved" : ""}`}>
        <div className="st-screen-header" role="status">
          <span><i />{solved ? "SIGNAL LOCKED" : "SIGNAL LOST"}</span>
          <span>RX / 06</span>
        </div>
        <SignalDisplay code={code} />
      </div>
      {solved ? (
        <div className="st-success">
          <h2>Signal empfangen!</h2>
          <p>Ein kleiner Ausflug in die Welt der Sounds – für uns zwei.</p>
          <button type="button" className="st-hint-button" onClick={reset}>Erneut abstimmen</button>
        </div>
      ) : (
        <>
          <p className="st-instruction">Finde die richtige Kombination, um das Signal zu entschlüsseln.</p>
          <div className="st-controls">
            {code.map((value, index) => <Knob key={index} index={index} value={value} onChange={(next) => setChannel(index, next)} />)}
          </div>
          <div className="st-hints">
            <button type="button" className="st-hint-button" disabled={hintCount === HINTS.length}
              onClick={() => setHintCount((count) => Math.min(count + 1, HINTS.length))}>
              {hintCount === HINTS.length ? "Alle Hinweise angezeigt" : `Hinweis ${hintCount + 1} / 3`}
            </button>
            <div aria-live="polite">
              {HINTS.slice(0, hintCount).map((hint, index) => <p key={hint}><span>{index + 1}.</span> {hint}</p>)}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
