import { Link } from "react-router-dom";
import SignalTuning from "../miniApps/signalTuning/SignalTuning";
import { isDayUnlocked, getUnlockMessage } from "../utils/calendarTime";

export default function SignalTuningPage() {
  if (!isDayUnlocked(6)) {
    return (
      <main className="day-page">
        <p className="day-date">6. Dezember</p>
        <article className="day-paper">
          <h1>Geduld, kleine Gurke!</h1>
          <p>{getUnlockMessage(6)}</p>
          <Link className="back-link" to="/tag/6">Zurück zum Türchen</Link>
        </article>
      </main>
    );
  }

  return (
    <main className="day-page signal-tuning-page">
      <h1>Signal Tuning</h1>
      <SignalTuning />
      <Link className="back-link" to="/tag/6">← Zurück zum Türchen</Link>
    </main>
  );
}
