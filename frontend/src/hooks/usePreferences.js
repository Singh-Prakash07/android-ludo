import { useState } from 'react';
import { getDefaultBackendUrl } from '../services/wsClient.js';

const STORAGE_KEY = 'ludo-arena.preferences';
const defaults = { playerName: '', sound: true, backendUrl: '' };

function readPreferences() {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(STORAGE_KEY)) };
  } catch {
    return defaults;
  }
}

export function usePreferences() {
  const [settings, setSettings] = useState(readPreferences);

  function updateSettings(changes) {
    const next = { ...settings, ...changes };
    setSettings(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage can be unavailable in private browsing. Keep this session playable.
    }
  }

  return { ...settings, backendUrl: settings.backendUrl || getDefaultBackendUrl(), updateSettings };
}
