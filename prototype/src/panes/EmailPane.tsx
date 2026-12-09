import { inbox } from '../mock/work';
import './panes.css';

/** Work email is view-only: no compose, reply or agent actions (spec §9.2). */
export default function EmailPane() {
  return (
    <div className="pane-body">
      <h3 className="pane-title">
        Work email <span className="badge">View only</span>
      </h3>
      <ul className="inbox">
        {inbox.map((m) => (
          <li key={m.id} className="inbox__row">
            <span className="inbox__from">{m.from}</span>
            <span className="inbox__subject">{m.subject}</span>
            <span className="inbox__at">{m.at}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
