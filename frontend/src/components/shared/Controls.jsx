import { useState } from 'react';
import { CircleHelp, Settings, Volume2, VolumeX } from 'lucide-react';
import { useGame } from '../../context/GameContext.jsx';
import { unlockAudio } from '../../services/sounds.js';
import { getDefaultBackendUrl, socketUrl } from '../../services/wsClient.js';
import Modal from './Modal.jsx';
import './Controls.css';

function SettingsForm({ onClose }) {
  const { preferences } = useGame();
  const [address, setAddress] = useState(preferences.backendUrl);
  const [invalid, setInvalid] = useState(false);

  function save(event) {
    event.preventDefault();
    const backendUrl = address.trim();
    try {
      socketUrl(backendUrl || getDefaultBackendUrl());
    } catch {
      setInvalid(true);
      return;
    }
    preferences.updateSettings({ backendUrl: backendUrl === getDefaultBackendUrl() ? '' : backendUrl });
    onClose();
  }

  return (
    <form onSubmit={save}>
      <label className="field">
        Game server
        <input value={address} onChange={(event) => setAddress(event.target.value)} />
      </label>
      {invalid && <p className="error-banner" role="alert">Enter a valid server address.</p>}
      <button type="button" onClick={() => setAddress(getDefaultBackendUrl())}>Use default server</button>
      <button className="action primary">Save</button>
    </form>
  );
}

export default function Controls({ showSettings = false }) {
  const [panel, setPanel] = useState(null);
  const { preferences: { sound, updateSettings }, playSound } = useGame();
  const close = () => setPanel(null);

  function toggleSound() {
    if (!sound) {
      unlockAudio();
      playSound('move');
    }
    updateSettings({ sound: !sound });
  }

  return (
    <div className="controls">
      <button className="icon-btn" aria-label="How to play" onClick={() => setPanel('help')}>
        <CircleHelp />
      </button>
      <button
        className="icon-btn"
        data-silent
        aria-label={sound ? 'Mute sound' : 'Enable sound'}
        onClick={toggleSound}
      >
        {sound ? <Volume2 /> : <VolumeX />}
      </button>
      {showSettings && (
        <button className="icon-btn" aria-label="Settings" onClick={() => setPanel('settings')}>
          <Settings />
        </button>
      )}
      {panel === 'help' && (
        <Modal title="How to play" onClose={close}>
          <ol className="rules">
            <li>Roll a 6 to bring a piece onto the board.</li>
            <li>A single possible move happens automatically. Otherwise, tap a glowing piece. Star spaces are safe.</li>
            <li>Land on a rival to send their piece back to the yard.</li>
            <li>Roll again after a 6, a capture, or reaching home. After two 6s in a row, the next roll can only be 1 to 5.</li>
            <li>Roll the exact number to reach the center. Once all four pieces are home, you keep your place and stop taking turns. Play continues until only one player remains.</li>
          </ol>
          <button className="action primary" onClick={close}>Got it</button>
        </Modal>
      )}
      {panel === 'settings' && (
        <Modal title="Settings" onClose={close}>
          <SettingsForm onClose={close} />
        </Modal>
      )}
    </div>
  );
}
