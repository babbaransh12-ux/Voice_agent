/* ─────────────────────────────────────────────
   ARIA Storage Module
   Wraps localStorage with namespacing + defaults
   ───────────────────────────────────────────── */
window.ARIA = window.ARIA || {};

ARIA.Storage = (() => {
  const PREFIX = 'aria_';

  function set(key, value) {
    try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); }
    catch(e) { console.error('[ARIA Storage] write error:', e); }
  }

  function get(key, defaultValue = null) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw !== null ? JSON.parse(raw) : defaultValue;
    } catch(e) { return defaultValue; }
  }

  function remove(key) { localStorage.removeItem(PREFIX + key); }

  /* ── Domain helpers ── */
  function getSettings() {
    return get('settings', {
      voiceName: '',
      rate: 1,
      pitch: 1,
      defaultCity: 'London',
      emailjsService: '',
      emailjsTemplate: '',
      emailjsKey: '',
    });
  }

  function saveSettings(s)    { set('settings', s); }
  function getCustomCommands(){ return get('custom_commands', []); }
  function saveCustomCommands(c){ set('custom_commands', c); }
  function getReminders()     { return get('reminders', []); }
  function saveReminders(r)   { set('reminders', r); }
  function getConversationHistory() { return get('history', []); }
  function saveConversationHistory(h) { set('history', h.slice(-100)); }
  function clearHistory()     { remove('history'); }
  function getDevices()       { return get('devices', null); }
  function saveDevices(d)     { set('devices', d); }

  return {
    set, get, remove,
    getSettings, saveSettings,
    getCustomCommands, saveCustomCommands,
    getReminders, saveReminders,
    getConversationHistory, saveConversationHistory, clearHistory,
    getDevices, saveDevices,
  };
})();
