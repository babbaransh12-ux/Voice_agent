/* ─────────────────────────────────────────────
   ARIA Commands Module
   Routes NLP intents to the correct handler
   ───────────────────────────────────────────── */
window.ARIA = window.ARIA || {};

ARIA.Commands = (() => {

  async function execute(rawText, nlp) {
    const { intent, entities } = nlp;

    switch (intent) {
      case 'greeting':        return handleGreeting();
      case 'goodbye':         return handleGoodbye();
      case 'help':            return handleHelp();
      case 'weather':         return await handleWeather(entities);
      case 'time':            return handleTime();
      case 'date':            return handleDate();
      case 'reminder':        return handleReminder(rawText, entities);
      case 'email':           return handleEmail();
      case 'smarthome_on':    return handleSmarthome('on', entities);
      case 'smarthome_off':   return handleSmarthome('off', entities);
      case 'smarthome_status':return { text: ARIA.SmartHome.getStatus(), type: 'smarthome' };
      case 'calculate':       return handleCalculate(entities, rawText);
      case 'joke':            return { text: ARIA.Knowledge.getJoke(), type: 'joke' };
      case 'knowledge':       return await handleKnowledge(entities, rawText);
      case 'custom':          return { text: nlp.customResponse, type: 'success' };
      case 'unknown':
      default:                return await handleUnknown(rawText);
    }
  }

  /* ── Handlers ── */

  function handleGreeting() {
    const h = new Date().getHours();
    const greet = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    const opts = [
      `${greet}! I'm ARIA, your advanced AI voice assistant. How can I help you today?`,
      `${greet}! Ready to assist. What would you like to do?`,
      `Hello! ARIA here — say "help" to explore what I can do!`,
      `Hey there! ${greet}! What can I help you with?`,
    ];
    return { text: opts[Math.floor(Math.random() * opts.length)], type: 'greeting' };
  }

  function handleGoodbye() {
    const opts = [
      'Goodbye! Have a wonderful day! 👋',
      'See you later! Don\'t hesitate to ask if you need anything. 😊',
      'Farewell! It was great helping you today. 🌟',
    ];
    return { text: opts[Math.floor(Math.random() * opts.length)], type: 'goodbye' };
  }

  function handleHelp() {
    return {
      text: `Here's what I can do for you:\n\n` +
        `🌤️  Weather  →  "What's the weather in Tokyo?"\n` +
        `⏰  Time     →  "What time is it?"\n` +
        `📅  Date     →  "What's today's date?"\n` +
        `🔔  Reminders→  "Remind me in 30 minutes" or "Set a reminder"\n` +
        `📧  Email    →  "Send an email"\n` +
        `🏠  Smart Home→  "Turn on the living room lights"\n` +
        `🧠  Knowledge→  "Who is Nikola Tesla?"\n` +
        `🔢  Calculate→  "What is 144 divided by 12?"\n` +
        `😄  Jokes    →  "Tell me a joke"\n` +
        `⚙️  Custom   →  Add custom commands in Settings`,
      type: 'help',
    };
  }

  async function handleWeather(entities) {
    const city = entities.city || ARIA.Storage.getSettings().defaultCity || 'London';
    try {
      const text = await ARIA.Weather.get(city);
      return { text, type: 'weather' };
    } catch(e) {
      return { text: `Sorry, I couldn't get weather for "${city}". ${e.message}`, type: 'error' };
    }
  }

  function handleTime() {
    const t = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    return { text: `🕐 The current time is ${t}.`, type: 'info' };
  }

  function handleDate() {
    const d = new Date().toLocaleDateString('en-US', { weekday:'long', year:'numeric', month:'long', day:'numeric' });
    return { text: `📅 Today is ${d}.`, type: 'info' };
  }

  function handleReminder(rawText, entities) {
    const lower = rawText.toLowerCase();

    /* Show reminders */
    if (lower.includes('show') || lower.includes('list') || lower.includes('my reminder')) {
      return ARIA.Reminders.list();
    }

    /* Quick timer via voice entities */
    if (entities.minutes || entities.hours || entities.seconds) {
      const ms   = ((entities.hours || 0) * 3600 + (entities.minutes || 0) * 60 + (entities.seconds || 0)) * 1000;
      const msg  = entities.message || 'Time\'s up!';
      ARIA.Reminders.setTimer(msg, ms);

      let parts = [];
      if (entities.hours)   parts.push(`${entities.hours} hour${entities.hours   > 1 ? 's' : ''}`);
      if (entities.minutes) parts.push(`${entities.minutes} minute${entities.minutes > 1 ? 's' : ''}`);
      if (entities.seconds) parts.push(`${entities.seconds} second${entities.seconds > 1 ? 's' : ''}`);

      return { text: `✅ Reminder set! I'll alert you in ${parts.join(' and ')}.`, type: 'success' };
    }

    /* Open modal for manual entry */
    ARIA.App.openReminderModal();
    return { text: 'Opening reminder form. Please fill in the details.', type: 'info' };
  }

  function handleEmail() {
    if (!ARIA.Email.isConfigured()) {
      return { text: '⚠️ Email is not configured yet. Open Settings and enter your EmailJS credentials.', type: 'error' };
    }
    ARIA.App.openEmailModal();
    return { text: 'Opening email composer. Fill in the recipient and message.', type: 'info' };
  }

  function handleSmarthome(action, entities) {
    const result = ARIA.SmartHome.control(entities.device || '', action);
    return { text: result, type: 'smarthome' };
  }

  function handleCalculate(entities, raw) {
    let expr = entities.expression || raw;
    if (!expr) return { text: 'Please provide an expression, e.g. "What is 12 times 8?"', type: 'info' };

    try {
      expr = expr
        .replace(/plus/gi, '+').replace(/minus/gi, '-')
        .replace(/times|multiplied by/gi, '*').replace(/divided by|over/gi, '/')
        .replace(/squared/gi, '**2').replace(/cubed/gi, '**3')
        .replace(/to the power of (\d+)/gi, '**$1')
        .replace(/percent of/gi, '/100*')
        .replace(/[^0-9+\-*/.()\s]/g, '').trim();

      if (!expr) throw new Error('empty expression');

      /* Safe evaluation — only math characters allowed */
      // eslint-disable-next-line no-new-func
      const result  = Function('"use strict"; return (' + expr + ')')();
      const display = Math.round(result * 1e8) / 1e8;
      return { text: `🔢 Result: ${display}`, type: 'calculate' };
    } catch(e) {
      return { text: 'I couldn\'t evaluate that. Try "What is 25 times 4?"', type: 'error' };
    }
  }

  async function handleKnowledge(entities, raw) {
    const query = entities.query || raw;
    if (!query) return { text: 'What would you like to know? Try "Who is Marie Curie?"', type: 'info' };
    try {
      const text = await ARIA.Knowledge.search(query);
      return { text, type: 'knowledge' };
    } catch(e) {
      return { text: `I couldn't find info about "${query}". ${e.message}`, type: 'error' };
    }
  }

  async function handleUnknown(raw) {
    /* Fallback: try a knowledge search */
    try {
      const text = await ARIA.Knowledge.search(raw);
      return { text, type: 'knowledge' };
    } catch(e) {
      return {
        text: `I'm not sure how to help with "${raw}". Try saying "help" to see what I can do! 😊`,
        type: 'unknown',
      };
    }
  }

  return { execute };
})();
