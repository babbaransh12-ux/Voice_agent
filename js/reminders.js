/* ─────────────────────────────────────────────
   ARIA Reminders Module
   Timer-based reminders with Browser Notifications
   ───────────────────────────────────────────── */
window.ARIA = window.ARIA || {};

ARIA.Reminders = (() => {
  let timers = {};   // id -> timeoutId

  function init() {
    /* Restore reminders from storage and reschedule active ones */
    const now  = Date.now();
    const list = ARIA.Storage.getReminders();
    const active = list.filter(r => r.time > now);

    active.forEach(r => {
      const delay = r.time - now;
      timers[r.id] = setTimeout(() => trigger(r), delay);
    });

    /* Prune expired reminders */
    ARIA.Storage.saveReminders(active);

    /* Request notification permission early */
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }

  function setTimer(message, delayMs, isoTime = null) {
    const id   = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const time = isoTime ? new Date(isoTime).getTime() : Date.now() + delayMs;
    const reminder = { id, message, time, created: Date.now() };

    const list = ARIA.Storage.getReminders();
    list.push(reminder);
    ARIA.Storage.saveReminders(list);

    const remaining = time - Date.now();
    timers[id] = setTimeout(() => trigger(reminder), Math.max(remaining, 0));
    return id;
  }

  function trigger(reminder) {
    /* Browser notification */
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('⏰ ARIA Reminder', {
        body: reminder.message,
        silent: false,
      });
    }

    /* In-app message */
    if (ARIA.App && ARIA.App.addMessage) {
      ARIA.App.addMessage('aria', `🔔 Reminder: ${reminder.message}`, 'reminder');
    }

    /* Speech */
    if (ARIA.Speech) {
      ARIA.Speech.speak(`Reminder: ${reminder.message}`);
    }

    /* Remove from storage & clean up timer */
    cancel(reminder.id);

    if (ARIA.App && ARIA.App.updateReminderList) {
      ARIA.App.updateReminderList();
    }
  }

  function cancel(id) {
    if (timers[id]) { clearTimeout(timers[id]); delete timers[id]; }
    const filtered = ARIA.Storage.getReminders().filter(r => r.id !== id);
    ARIA.Storage.saveReminders(filtered);
  }

  function list() {
    const now    = Date.now();
    const active = ARIA.Storage.getReminders().filter(r => r.time > now);

    if (!active.length) return { text: 'You have no active reminders.', type: 'info' };

    const lines = active.map(r =>
      `• "${r.message}"  —  ${new Date(r.time).toLocaleString()}`
    ).join('\n');

    return { text: `📋 Active reminders (${active.length}):\n${lines}`, type: 'info' };
  }

  return { init, setTimer, cancel, list };
})();
