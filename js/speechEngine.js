/* ─────────────────────────────────────────────
   ARIA Speech Engine
   Wraps Web Speech API (recognition + synthesis)
   ───────────────────────────────────────────── */
window.ARIA = window.ARIA || {};

ARIA.Speech = (() => {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const supported = !!SpeechRecognition;

  let recognition = null;
  let synthesis   = window.speechSynthesis;
  let voices      = [];
  let isListening = false;
  let onResult    = null;
  let onState     = null;

  /* ── Init ── */
  function init(resultCb, stateCb) {
    onResult = resultCb;
    onState  = stateCb;

    if (synthesis) {
      synthesis.onvoiceschanged = loadVoices;
      loadVoices();
    }

    if (!supported) { console.warn('[ARIA Speech] SpeechRecognition not supported'); return false; }

    recognition = new SpeechRecognition();
    recognition.continuous      = false;
    recognition.interimResults  = true;
    recognition.lang            = 'en-US';
    recognition.maxAlternatives = 1;

    recognition.onstart = () => { isListening = true;  onState && onState('listening'); };
    recognition.onend   = () => { isListening = false; onState && onState('idle'); };

    recognition.onresult = (e) => {
      const transcript = Array.from(e.results).map(r => r[0].transcript).join('');
      const final      = e.results[e.results.length - 1].isFinal;
      onResult && onResult(transcript, final);
    };

    recognition.onerror = (e) => {
      console.error('[ARIA Speech] Error:', e.error);
      isListening = false;
      onState && onState('error', e.error);
      setTimeout(() => onState && onState('idle'), 2500);
    };

    return true;
  }

  /* ── Voice loading ── */
  function loadVoices() {
    voices = synthesis.getVoices();
    const sel = document.getElementById('voice-select');
    if (!sel) return;
    sel.innerHTML = voices.map(v =>
      `<option value="${v.name}">${v.name} (${v.lang})</option>`
    ).join('');
    const saved = ARIA.Storage.getSettings().voiceName;
    if (saved) sel.value = saved;
  }

  /* ── Recognition control ── */
  function startListening() {
    if (!supported || isListening) return;
    try { recognition.start(); }
    catch(e) { console.warn('[ARIA Speech] Cannot start:', e); }
  }

  function stopListening() {
    if (recognition && isListening) recognition.stop();
  }

  /* ── Synthesis ── */
  function speak(text, onEnd) {
    if (!synthesis) return;
    synthesis.cancel();

    const utter = new SpeechSynthesisUtterance(text);
    const s = ARIA.Storage.getSettings();
    utter.rate  = s.rate  || 1;
    utter.pitch = s.pitch || 1;

    const v = voices.find(x => x.name === s.voiceName);
    if (v) utter.voice = v;

    utter.onstart = () => onState && onState('speaking');
    utter.onend   = () => { onState && onState('idle'); onEnd && onEnd(); };
    utter.onerror = () => onState && onState('idle');

    synthesis.speak(utter);
  }

  function stopSpeaking() { synthesis && synthesis.cancel(); }

  return {
    init, startListening, stopListening, speak, stopSpeaking,
    isSupported: () => supported,
    isListening: () => isListening,
    getVoices:   () => voices,
  };
})();
