import { Link } from 'react-router';
import { t } from '../strings';

export function NotFound() {
  return (
    <div className="empty">
      <h2>{t.entryNotFound}</h2>
      <Link className="btn" to="/" replace>
        {t.backToJournal}
      </Link>
    </div>
  );
}
