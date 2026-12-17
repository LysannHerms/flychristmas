import { useState, type KeyboardEvent } from "react";
import { Eye, Hash, RotateCcw, Shuffle, Undo2 } from "lucide-react";
import type { MiniAppProps } from "../miniAppRegistry";
import {
  distance, EMPTY, GOAL, isSolved, move, newGame, reset, SIZE, undo,
} from "./puzzle";
import "./pickleShuffle.css";

function Picture({ src, onError }: { src?: string; onError: () => void }) {
  if (src) {
    return <img className="ps-art" src={src} alt="" draggable={false} onError={onError} />;
  }
  return <span className="ps-art ps-poster" aria-hidden="true">
    <i /><i /><i /><i />
  </span>;
}

export default function PickleShuffle({ item }: MiniAppProps) {
  const [game, setGame] = useState(() => newGame());
  const [numbers, setNumbers] = useState(false);
  const [preview, setPreview] = useState(false);
  const [failed, setFailed] = useState<string>();
  const { board, history } = game;
  const hole = board.indexOf(EMPTY);
  const won = isSolved(board);
  const full = preview || won;
  const image = failed === item.image ? undefined : item.image;
  const picture = <Picture src={image} onError={() => setFailed(item.image)} />;

  function handleKey(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") setPreview(false);
    if (full || event.metaKey || event.altKey || event.ctrlKey) return;
    // Pfeiltasten bewegen das angrenzende Teil in Pfeilrichtung.
    const delta: Record<string, number> = {
      ArrowLeft: 1, ArrowRight: -1, ArrowUp: SIZE, ArrowDown: -SIZE,
    };
    if (!(event.key in delta)) return;
    event.preventDefault();
    const tile = board[hole + delta[event.key]];
    if (tile !== undefined) setGame(g => move(g, tile));
  }

  return (
    <section className="pickle-shuffle" aria-label="Schiebepuzzle" onKeyDown={handleKey}>
      <div className="ps-bar">
        <span className="ps-score" role="status">
          {won && "Gelöst! · "}{history.length} {history.length === 1 ? "Zug" : "Züge"}
        </span>
        {!won && <>
          <button type="button" aria-pressed={numbers} disabled={preview}
            onClick={() => setNumbers(n => !n)}>
            <Hash size={16} aria-hidden /> Zahlen
          </button>
          <button type="button" aria-pressed={preview} onClick={() => setPreview(p => !p)}>
            <Eye size={17} aria-hidden /> {preview ? "Zurück" : "Vorlage"}
          </button>
        </>}
      </div>
      <div className="ps-board" style={{ "--size": SIZE } as React.CSSProperties}
        role="group" aria-label="5 mal 5 Felder" tabIndex={0}>
        {!full && GOAL.slice(0, EMPTY).map(tile => {
          const at = board.indexOf(tile);
          const movable = distance(at, hole) === 1;
          return (
            <button type="button" key={tile} className="ps-tile"
              aria-label={`Teil ${tile + 1}, Reihe ${Math.floor(at / SIZE) + 1}, Spalte ${at % SIZE + 1}`}
              aria-disabled={!movable} tabIndex={movable ? 0 : -1}
              onClick={() => setGame(g => move(g, tile))}
              style={{ transform: `translate(${at % SIZE * 100}%, ${Math.floor(at / SIZE) * 100}%)` }}>
              <span className="ps-crop">
                <span className="ps-sheet" style={{
                  left: `${-(tile % SIZE) * 100}%`,
                  top: `${-Math.floor(tile / SIZE) * 100}%`,
                }}>{picture}</span>
                {numbers && <span className="ps-number">{tile + 1}</span>}
              </span>
            </button>
          );
        })}
        {full && <div className="ps-whole" role="img"
          aria-label={won ? "Gelöstes Puzzle" : "Bildvorlage"}>{picture}</div>}
      </div>
      <div className="ps-actions">
        {won ? (
          <button type="button" onClick={() => setGame(newGame(game.start))}>
            <Shuffle size={18} aria-hidden /> Neu mischen
          </button>
        ) : (
          <button type="button" disabled={preview || !history.length} onClick={() => setGame(undo)}>
            <Undo2 size={18} aria-hidden /> Undo
          </button>
        )}
        <button type="button" disabled={preview || !history.length} onClick={() => setGame(reset)}>
          <RotateCcw size={17} aria-hidden /> Reset
        </button>
      </div>
      <div className="ps-tip">
        {won ? "Noch eine Runde?" : preview ? "Mit „Zurück“ geht’s weiter." :
          "Tippe auf ein Teil neben dem freien Feld."}
      </div>
    </section>
  );
}
