import {
  useEffect,
  useState,
} from "react";
import {
  Link,
  useParams,
  useSearchParams,
} from "react-router-dom";
import type { CalendarDay } from "../data/calendar";
import AppUnlockPanel from "../components/AppUnlockPanel";
import StormPlayer from "../components/StormPlayer";
import MysterySong from "../components/MysterySong";
import { getMiniApp, PUZZLE_ID } from "../miniApps/miniAppRegistry";
import { getCalendarDay } from "../services/calendarContent";
import {
  isDayUnlocked,
  getUnlockMessage,
} from "../utils/calendarTime";

function isSpotifyTrackUrl(url: string) {
  try {
    const parsedUrl = new URL(url);
    const parts = parsedUrl.pathname
      .split("/")
      .filter(Boolean);
    const trackIndex = parts.indexOf("track");

    return (
      parsedUrl.hostname === "open.spotify.com" &&
      trackIndex >= 0 &&
      /^[A-Za-z0-9]{22}$/.test(
        parts[trackIndex + 1] ?? "",
      )
    );
  } catch {
    return false;
  }
}

export default function DayPage() {
  const { day } = useParams();
  const [searchParams] = useSearchParams();

  const dayNumber = Number(day);
  const validDay =
    Number.isInteger(dayNumber) &&
    dayNumber >= 1 &&
    dayNumber <= 24;

  const [item, setItem] =
    useState<CalendarDay | null>(null);

  const [loadState, setLoadState] = useState<
    "loading" | "ready" | "error"
  >("loading");

  useEffect(() => {
    let cancelled = false;

    setLoadState("loading");

    getCalendarDay(dayNumber)
      .then((calendarDay) => {
        if (cancelled) return;

        setItem(calendarDay);
        setLoadState("ready");
      })
      .catch(() => {
        if (cancelled) return;

        setLoadState("error");
      });

    return () => {
      cancelled = true;
    };
  }, [dayNumber]);

  if (!validDay) {
    return (
      <main className="day-page">
        <h1>Dieses Türchen gibt es nicht.</h1>

        <Link to="/">
          Zurück zum Kalender
        </Link>
      </main>
    );
  }

  // Diese Prüfung muss vor dem Supabase-Ergebnis stehen:
  // Die RLS blendet zukünftige Datensätze vollständig aus.
  // Ohne diese Reihenfolge würde ein gesperrtes Türchen daher
  // fälschlich wie ein nicht vorhandenes Türchen aussehen.
  if (!isDayUnlocked(dayNumber)) {
    return (
      <main className="day-page">
        <p className="day-date">
          {dayNumber}. Dezember
        </p>

        <div className="day-paper">
          <span className="eyebrow">
            NOCH VERSCHLOSSEN
          </span>

          <h1>Geduld, kleine Gurke!</h1>

          <p>{getUnlockMessage(dayNumber)}</p>

          <Link
            className="back-link"
            to="/"
          >
            Zurück zum Kalender
          </Link>
        </div>
      </main>
    );
  }

  if (loadState === "loading") {
    return (
      <main className="day-page">
        <p className="day-status">
          Türchen wird geladen …
        </p>
      </main>
    );
  }

  if (loadState === "error") {
    return (
      <main className="day-page">
        <article className="day-paper">
          <h1>
            Das Türchen konnte gerade nicht geladen
            werden.
          </h1>

          <Link
            className="back-link"
            to="/"
          >
            Zurück zum Kalender
          </Link>
        </article>
      </main>
    );
  }

  if (!item) {
    return (
      <main className="day-page">
        <h1>Dieses Türchen gibt es nicht.</h1>

        <Link to="/">
          Zurück zum Kalender
        </Link>
      </main>
    );
  }

  const bonusUnlocked =
    item.hasNfcBonus &&
    Boolean(item.bonusToken) &&
    searchParams.get("bonus") === item.bonusToken;

  const appId = item.day === 22 ? PUZZLE_ID : item.appId;
  const MiniAppComponent = getMiniApp(appId)?.Component;
  const isPuzzle = appId === PUZZLE_ID;

  const isCucumberOracle =
    appId === "cucumber-oracle";

  const isDrumMachine =
    appId === "drum-machine";

  const isOcarina = item.day === 12;
  const isSignalTuning = item.day === 6;

  const isSoundLab =
    appId === "sound-labor";

  return (
    <main className="day-page">
      <p className="day-date">
        {item.day}. Dezember
      </p>

      <article
        className={
          isCucumberOracle
            ? "day-paper day-paper--oracle"
            : "day-paper"
        }
      >
        {!MiniAppComponent && (
          <div
            className="day-illustration"
            aria-hidden="true"
          >
            ✦
          </div>
        )}

        <h1>{item.title}</h1>

        <p style={{ whiteSpace: "pre-wrap" }}>{item.message}</p>

        {isSignalTuning && (
          <Link className="content-link" to="/tag/6/signal-tuning">
            Signal empfangen →
          </Link>
        )}

        {item.audioUrl && (
  <StormPlayer key={item.audioUrl} url={item.audioUrl} />
)}

{isOcarina && (
  <Link className="content-link" to="/tag/12/ocarina">
    Ocarina spielen →
  </Link>
)}
        {isDrumMachine && (
          <AppUnlockPanel
            appId="drum-machine"
            appPath="/tag/16/beat-it"
          />
        )}

        {isSoundLab && (
          <AppUnlockPanel
            appId="sound-labor"
            appPath="/tag/24/open-session"
          />
        )}

        {isPuzzle && MiniAppComponent && (
          <MiniAppComponent item={item} />
        )}

        {!isPuzzle && !isSignalTuning && item.image && (
          <img
            className="day-image"
            src={item.image}
            alt={item.title}
          />
        )}

        {item.url && isSpotifyTrackUrl(item.url) ? (
          <MysterySong url={item.url} />
        ) : item.url ? (
          <a
            className="content-link"
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            Überraschung öffnen ↗
          </a>
        ) : null}

        {!isPuzzle && MiniAppComponent && (
          <MiniAppComponent item={item} />
        )}

        {item.hasNfcBonus && (
          <div className="bonus-section">
            {bonusUnlocked ? (
              <>
                <span className="eyebrow">
                  GEHEIME ÜBERRASCHUNG
                </span>

                <h2>Ein verstecktes Extra!</h2>

                <p>{item.bonusText}</p>
              </>
            ) : (
              <p>
                In diesem Türchen versteckt sich noch
                ein kleines Geheimnis ...
              </p>
            )}
          </div>
        )}

        <Link
          className="back-link"
          to="/"
        >
          ← Zurück zum Kalender
        </Link>
      </article>
    </main>
  );
}
