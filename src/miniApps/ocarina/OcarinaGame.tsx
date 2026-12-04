import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import stand from "./assets/stand.webp";
import fly from "./assets/fly.webp";
import sleep from "./assets/sleep.webp";
import dance from "./assets/dance.webp";
import peck from "./assets/peck.webp";
import ocarina from "./assets/ocarina.webp";
import "./ocarinaGame.css";

type Note = "L" | "R" | "A" | "Y" | "X";
type Pose = "stand" | "fly" | "sleep" | "dance" | "peck";
type Move = "idle" | "fire" | "forest" | "sleep" | "time" | "sun" | "storm" | "gallop" | "dance" | "polka" | "light" | "shadow" | "spirit" | "water" | "peck" | "fly";

const images: Record<Pose, string> = { stand, fly, sleep, dance, peck };
const pitches: Record<Note, number> = {
  L: 293.6648,
  R: 349.2282,
  A: 440,
  Y: 493.8833,
  X: 587.3295,
};
// Add the URLs of your individual flute recordings here later.
const samples: Partial<Record<Note, string>> = {};

const songs: { title: string; notes: string; move: Move }[] = [
  { title: "Bolero des Feuers", notes: "RLRLARAR", move: "fire" },
  { title: "Menuett des Waldes", notes: "LXYAYA", move: "forest" },
  { title: "Zeldas Wiegenlied", notes: "YXAYXA", move: "sleep" },
  { title: "Hymne der Zeit", notes: "ALRALR", move: "time" },
  { title: "Hymne der Sonne", notes: "ARXARX", move: "sun" },
  { title: "Hymne des Sturms", notes: "LRXLRX", move: "storm" },
  { title: "Eponas Lied", notes: "XYAXYA", move: "gallop" },
  { title: "Salias Lied", notes: "RAYRAY", move: "dance" },
  { title: "Vogelscheuchenpolka", notes: "RLRLRLRL", move: "polka" },
  { title: "Kantate des Lichts", notes: "XAXAYX", move: "light" },
  { title: "Nocturne des Schattens", notes: "YAALYAR", move: "shadow" },
  { title: "Requiem des Geistes", notes: "LRLARL", move: "spirit" },
  { title: "Serenade des Wassers", notes: "LRAAY", move: "water" },
];

// Different sprite sequences AND different movement paths for each song.
const motions: Record<Move, { poses: Pose[]; frameMs: number; duration: number }> = {
  idle: { poses: ["stand"], frameMs: 1000, duration: 0 },
  fire: { poses: ["dance", "fly", "dance", "stand"], frameMs: 150, duration: 3800 },
  forest: { poses: ["stand", "dance", "stand"], frameMs: 450, duration: 3800 },
  sleep: { poses: ["sleep"], frameMs: 1000, duration: 5000 },
  time: { poses: ["stand", "dance"], frameMs: 450, duration: 3600 },
  sun: { poses: ["stand", "dance", "fly", "stand"], frameMs: 200, duration: 3500 },
  storm: { poses: ["fly", "dance"], frameMs: 110, duration: 3600 },
  gallop: { poses: ["stand", "dance", "stand", "fly"], frameMs: 150, duration: 3800 },
  dance: { poses: ["dance", "stand", "dance", "peck"], frameMs: 240, duration: 4200 },
  polka: { poses: ["dance", "fly", "dance", "peck"], frameMs: 145, duration: 4000 },
  light: { poses: ["stand", "fly", "dance"], frameMs: 650, duration: 4000 },
  shadow: { poses: ["peck", "stand"], frameMs: 500, duration: 4000 },
  spirit: { poses: ["fly"], frameMs: 1000, duration: 4200 },
  water: { poses: ["stand", "dance", "fly", "stand"], frameMs: 350, duration: 4000 },
  peck: { poses: ["peck", "stand", "peck"], frameMs: 220, duration: 1300 },
  fly: { poses: ["fly", "dance"], frameMs: 120, duration: 1800 },
};

const randomMoves: Move[] = ["peck", "sun", "dance", "gallop", "forest", "water", "fly"];
const holes: { note: Note; x: number; y: number }[] = [
  { note: "L", x: 19.7, y: 76.4 },
  { note: "R", x: 34.6, y: 67.3 },
  { note: "A", x: 50.6, y: 58.0 },
  { note: "Y", x: 67.6, y: 58.0 },
  { note: "X", x: 82.6, y: 50.0 },
];

type Animation = { move: Move; id: number; title: string };

export default function OcarinaGame() {
  const [animation, setAnimation] = useState<Animation>({ move: "idle", id: 0, title: "" });
  const [pose, setPose] = useState<Pose>("stand");
  const [active, setActive] = useState<Note | null>(null);
  const [phrase, setPhrase] = useState("");
  const [drag, setDrag] = useState({ x: 0, y: 0 });
  const [held, setHeld] = useState(false);
  const buffer = useRef("");
  const phraseTimer = useRef<number | undefined>(undefined);
  const flashTimer = useRef<number | undefined>(undefined);
  const audio = useRef<AudioContext | null>(null);
  const lastRandom = useRef<Move>("idle");
  const pointer = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const lockedUntil = useRef(0);
  const lastNote = useRef(0);

  function startMove(move: Move, title = "") {
    if (title) lockedUntil.current = Date.now() + motions[move].duration;
    setAnimation(previous => ({ move, id: previous.id + 1, title }));
    setPose(motions[move].poses[0]);
  }

  useEffect(() => {
    const motion = motions[animation.move];
    let frame = 0;
    const tick = motion.poses.length > 1 ? window.setInterval(() => {
      frame = (frame + 1) % motion.poses.length;
      setPose(motion.poses[frame]);
    }, motion.frameMs) : undefined;
    const end = motion.duration ? window.setTimeout(() => {
      setPose("stand");
      setAnimation(previous => ({ move: "idle", id: previous.id + 1, title: "" }));
    }, motion.duration) : undefined;
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(end);
    };
  }, [animation]);

  function randomMove() {
    if (Date.now() < lockedUntil.current || pointer.current) return;
    const choices = randomMoves.filter(move => move !== lastRandom.current);
    const next = choices[Math.floor(Math.random() * choices.length)];
    lastRandom.current = next;
    startMove(next);
  }

  function playSound(note: Note) {
    const sample = samples[note];
    if (sample) {
      void new Audio(sample).play().catch(() => undefined);
      return;
    }
    try {
      const ctx = audio.current ?? (audio.current = new AudioContext());
      if (ctx.state === "suspended") void ctx.resume();
      const t = ctx.currentTime;
      const envelope = ctx.createGain();
      envelope.gain.setValueAtTime(0.001, t);
      envelope.gain.exponentialRampToValueAtTime(0.22, t + 0.035);
      envelope.gain.exponentialRampToValueAtTime(0.001, t + 0.40);
      envelope.connect(ctx.destination);
      [1, 2, 3].forEach((harmonic, index) => {
        const oscillator = ctx.createOscillator();
        const gain = ctx.createGain();
        oscillator.type = "sine";
        oscillator.frequency.value = pitches[note] * harmonic;
        gain.gain.value = [1, 0.12, 0.035][index];
        oscillator.connect(gain).connect(envelope);
        oscillator.start(t);
        oscillator.stop(t + 0.43);
        oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
      });
      window.setTimeout(() => envelope.disconnect(), 600);
    } catch { /* Audio may be unavailable in the browser. */ }
  }

  function playNote(note: Note) {
    playSound(note);
    setActive(note);
    window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setActive(null), 180);
    window.clearTimeout(phraseTimer.current);
    if (Date.now() - lastNote.current > 3500) buffer.current = "";
    lastNote.current = Date.now();
    buffer.current = (buffer.current + note).slice(-8);
    setPhrase(buffer.current);

    const match = songs.find(song => buffer.current.endsWith(song.notes));
    if (match) {
      buffer.current = "";
      startMove(match.move, match.title);
      phraseTimer.current = window.setTimeout(() => setPhrase(""), 1400);
      return;
    }

    // Do not restart the bird with each note. Unknown phrases get a random
    // move only after a short pause. Keep the matcher alive for slower players.
    phraseTimer.current = window.setTimeout(() => {
      if (buffer.current) randomMove();
      setPhrase("");
    }, 1400);
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (/INPUT|TEXTAREA|SELECT/.test((event.target as HTMLElement)?.tagName ?? "")) return;
      const key = event.key.toUpperCase();
      if (Object.hasOwn(pitches, key)) {
        event.preventDefault();
        playNote(key as Note);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    Object.values(images).forEach(src => { const image = new Image(); image.src = src; });
    return () => {
      window.clearTimeout(phraseTimer.current);
      window.clearTimeout(flashTimer.current);
      if (audio.current) { void audio.current.close(); audio.current = null; }
    };
  }, []);

  function grab(event: ReactPointerEvent<HTMLDivElement>) {
    if (!event.isPrimary) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    setHeld(true);
  }
  function moveBird(event: ReactPointerEvent<HTMLDivElement>) {
    const p = pointer.current;
    if (!p || p.id !== event.pointerId) return;
    const x = event.clientX - p.x;
    const y = event.clientY - p.y;
    if (Math.hypot(x, y) > 10) p.moved = true;
    setDrag({ x: Math.max(-100, Math.min(100, x)), y: Math.max(-145, Math.min(40, y)) });
  }
  function release(event: ReactPointerEvent<HTMLDivElement>) {
    const p = pointer.current;
    if (!p || p.id !== event.pointerId) return;
    pointer.current = null;
    setHeld(false);
    setDrag({ x: 0, y: 0 });
    lockedUntil.current = 0;
    if (p.moved) startMove("fly");
    else randomMove();
  }

  return (
    <section className="oc-game" aria-label="Ocarina-Spiel">
      <div className="oc-stage">
        <div className="oc-ground-shadow" aria-hidden="true" />
        <div className="oc-drag" style={{ transform: `translate(${drag.x}px, ${drag.y}px)` }}
          onPointerDown={grab} onPointerMove={moveBird} onPointerUp={release} onPointerCancel={release}>
          <div key={animation.id} className={`oc-bird oc-${held ? "held" : animation.move}`}>
            <img className={`oc-sprite oc-pose-${held ? "fly" : pose}`} src={images[held ? "fly" : pose]} alt="Weißes Huhn" draggable={false} />
          </div>
        </div>
        <p className="oc-caption" aria-live="polite">{animation.title || "\u00a0"}</p>
      </div>
      <div className="oc-instrument">
        <img src={ocarina} alt="Blaue Ocarina" draggable={false} />
        {holes.map(hole => (
          <button key={hole.note} type="button" aria-label={`Ton ${hole.note}`}
            className={`oc-hole ${active === hole.note ? "oc-active" : ""}`}
            style={{ left: `${hole.x}%`, top: `${hole.y}%` }}
            onClick={() => playNote(hole.note)}>
            <span>{hole.note}</span>
          </button>
        ))}
      </div>
      <p className="oc-phrase" aria-hidden="true">{phrase.split("").join(" · ") || "\u00a0"}</p>
      <p className="oc-hint">Spiele die Ocarina, um zu sehen was passiert.</p>
    </section>
  );
}
