/* ─────────────────────────────────────────────
   ARIA Email Module
   EmailJS integration (free browser-side SMTP)
   ───────────────────────────────────────────── */
window.ARIA = window.ARIA || {};

ARIA.Email = (() => {
  function isConfigured() {
    const s = ARIA.Storage.getSettings();
    return !!(s.emailjsService && s.emailjsTemplate && s.emailjsKey);
  }

  function initEmailJS() {
    const s = ARIA.Storage.getSettings();
    if (s.emailjsKey && typeof emailjs !== 'undefined') {
      try { emailjs.init(s.emailjsKey); return true; }
      catch(e) { console.error('[ARIA Email] EmailJS init failed:', e); }
    }
    return false;
  }

  async function send(to, subject, message) {
    if (!isConfigured()) {
      throw new Error('EmailJS not configured. Please set Service ID, Template ID, and Public Key in Settings.');
    }

    initEmailJS();

    const s = ARIA.Storage.getSettings();
    const templateParams = {
      to_email:  to,
      to_name:   to.split('@')[0],
      subject:   subject,
      message:   message,
      from_name: 'ARIA Voice Assistant',
      reply_to:  to,
    };

    await emailjs.send(s.emailjsService, s.emailjsTemplate, templateParams);
    return true;
  }

  return { isConfigured, initEmailJS, send };
})();
