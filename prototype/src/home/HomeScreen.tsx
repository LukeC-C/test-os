import Clock from './Clock';
import NotificationStack from './NotificationStack';
import OpenIndicator from './OpenIndicator';
import './home.css';

export default function HomeScreen() {
  return (
    <div className="home" data-testid="home">
      <OpenIndicator />
      <button className="home__fullscreen" onClick={() => document.documentElement.requestFullscreen?.().catch(() => {})}>
        Full screen
      </button>
      <Clock />
      <div className="home__notifications">
        <NotificationStack />
      </div>
    </div>
  );
}
