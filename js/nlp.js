/* ─────────────────────────────────────────────
   ARIA NLP Module
   Intent detection + entity extraction
   ───────────────────────────────────────────── */
window.ARIA = window.ARIA || {};

ARIA.NLP = (() => {
  /* Intent definitions — [patterns, priority]
     Higher priority wins on tie                 */
  const INTENTS = [
    { name: 'greeting',        priority: 1,  patterns: ['hello','hi','hey','good morning','good afternoon','good evening','howdy','greetings','what\'s up'] },
    { name: 'goodbye',         priority: 1,  patterns: ['bye','goodbye','see you','farewell','exit','quit','stop','shut down'] },
    { name: 'help',            priority: 1,  patterns: ['help','what can you do','capabilities','commands','guide me','how do i'] },
    { name: 'weather',         priority: 3,  patterns: ['weather','temperature','forecast','rain','sunny','cloudy','hot outside','cold outside','humidity','wind speed'] },
    { name: 'time',            priority: 2,  patterns: ['what time','current time','tell me the time','what\'s the time','time is it'] },
    { name: 'date',            priority: 2,  patterns: ['what date','what day','today\'s date','what\'s today','current date','day is it'] },
    { name: 'reminder',        priority: 3,  patterns: ['remind me','set a reminder','set alarm','set timer','alert me','schedule a','notify me','my reminders','show reminders','list reminders'] },
    { name: 'email',           priority: 3,  patterns: ['send email','compose email','write email','send a mail','send an email','email to'] },
    { name: 'smarthome_on',    priority: 4,  patterns: ['turn on','switch on','enable','activate','put on'] },
    { name: 'smarthome_off',   priority: 4,  patterns: ['turn off','switch off','disable','deactivate','shut off'] },
    { name: 'smarthome_status',priority: 3,  patterns: ['smart home status','home status','device status','what devices','show devices','list devices'] },
    { name: 'calculate',       priority: 2,  patterns: ['calculate','compute','what is','solve','plus','minus','times','multiplied','divided','squared','percent'] },
    { name: 'joke',            priority: 2,  patterns: ['tell me a joke','make me laugh','funny','humor','something funny'] },
    { name: 'knowledge',       priority: 1,  patterns: ['who is','who was','what is','tell me about','explain','define','describe','information about','wikipedia'] },
    { name: 'news',            priority: 2,  patterns: ['news','headlines','latest news','today\'s news'] },
  ];

  function detect(rawText) {
    const text = rawText.toLowerCase().trim();

    /* 1. Check custom commands first */
    for (const cmd of ARIA.Storage.getCustomCommands()) {
      if (text.includes(cmd.trigger.toLowerCase())) {
        return { intent: 'custom', confidence: 1.0, entities: {}, customResponse: cmd.response };
      }
    }

    /* 2. Score every intent */
    const scores = INTENTS.map(intent => {
      let score = 0;
      for (const p of intent.patterns) {
        if (text.includes(p)) score += p.split(' ').length * intent.priority;
      }
      return { name: intent.name, score };
    }).filter(x => x.score > 0).sort((a, b) => b.score - a.score);

    if (!scores.length) return { intent: 'unknown', confidence: 0, entities: {} };

    const best = scores[0];
    return {
      intent:     best.name,
      confidence: Math.min(best.score / 12, 1.0),
      entities:   extractEntities(text, best.name),
    };
  }

  function extractEntities(text, intent) {
    const e = {};

    if (intent === 'weather') {
      const pat = [
        /weather in ([a-z\s]+?)(?:\?|$)/i,
        /weather for ([a-z\s]+?)(?:\?|$)/i,
        /temperature in ([a-z\s]+?)(?:\?|$)/i,
        /forecast (?:for|in) ([a-z\s]+?)(?:\?|$)/i,
        /in ([a-z\s]+?) weather/i,
      ];
      for (const r of pat) { const m = text.match(r); if (m) { e.city = m[1].trim(); break; } }
    }

    if (intent === 'smarthome_on' || intent === 'smarthome_off') {
      const devKw = ['living room lights','bedroom lights','kitchen lights','bathroom lights',
        'lights','fan','ceiling fan','tv','television','air conditioner','ac','heater',
        'lock','front door','garage door','garage','lamp','thermostat'];
      for (const kw of devKw) { if (text.includes(kw)) { e.device = kw; break; } }
    }

    if (intent === 'reminder') {
      const min = text.match(/(\d+)\s*minute/i);
      const hr  = text.match(/(\d+)\s*hour/i);
      const sec = text.match(/(\d+)\s*second/i);
      if (min) e.minutes = parseInt(min[1]);
      if (hr)  e.hours   = parseInt(hr[1]);
      if (sec) e.seconds = parseInt(sec[1]);
      const msgMatch = text.match(/remind(?:er)?(?:\s+me)?\s+(?:to|about|that)?\s*(.+?)(?:\s+in\s+\d|\s+at\s|\s+for\s|$)/i);
      if (msgMatch) e.message = msgMatch[1].trim();
    }

    if (intent === 'knowledge') {
      const qpat = [/who (?:is|was) (.+)/i, /what is (.+)/i, /tell me about (.+)/i,
                    /explain (.+)/i, /define (.+)/i, /describe (.+)/i, /information about (.+)/i];
      for (const r of qpat) { const m = text.match(r); if (m) { e.query = m[1].trim(); break; } }
    }

    if (intent === 'calculate') {
      const m = text.match(/(?:what is|calculate|compute|solve)\s*(.+)/i);
      if (m) e.expression = m[1].trim();
    }

    return e;
  }

  return { detect };
})();
