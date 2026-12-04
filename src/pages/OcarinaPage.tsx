import { Link } from "react-router-dom";
import OcarinaGame from "../miniApps/ocarina/OcarinaGame";
import { isDayUnlocked, getUnlockMessage } from "../utils/calendarTime";

export default function OcarinaPage() {
  if (!isDayUnlocked(12)) {
    return (
      <main className="day-page">
        <p className="day-date">12. Dezember</p>
        <article className="day-paper">
          <h1>Geduld, kleine Gurke!</h1>
          <p>{getUnlockMessage(12)}</p>
          <Link className="back-link" to="/tag/12">Zurück zum Türchen</Link>
        </article>
      </main>
    );
  }

  return (
    <main className="day-page ocarina-page">
      <h1>Ocarina</h1>
      <OcarinaGame />
      <Link className="back-link" to="/tag/12">← Zurück zum Türchen</Link>
    </main>
  );
}
