/* ─────────────────────────────────────────────
   ARIA Main App — Orchestrator
   Wires everything together
   ───────────────────────────────────────────── */
window.ARIA = window.ARIA || {};

ARIA.App = (() => {
  /* State */
  let appState = 'idle';  // idle | listening | speaking | processing
  let conversationHistory = [];

  /* DOM refs (set after DOMContentLoaded) */
  let orb, orbIcon, micBtn, micIcon, statusText, interimText, convInner, waveform, textInput;

  /* ─────────────────────────────────────────── */
  /*  INIT                                        */
  /* ─────────────────────────────────────────── */
  function init() {
    orb          = document.getElementById('orb');
    orbIcon      = document.getElementById('orb-icon');
    micBtn       = document.getElementById('mic-btn');
    micIcon      = document.getElementById('mic-icon');
    statusText   = document.getElementById('status-text');
    interimText  = document.getElementById('interim-text');
    convInner    = document.getElementById('conversation-inner');
    waveform     = document.getElementById('waveform');
    textInput    = document.getElementById('text-input');

    /* Browser compatibility check */
    checkBrowser();

    /* Speech engine */
    ARIA.Speech.init(onSpeechResult, onStateChange);

    /* Modules */
    ARIA.SmartHome.init();
    ARIA.Reminders.init();

    /* EmailJS */
    ARIA.Email.initEmailJS();

    /* Load conversation history */
    conversationHistory = ARIA.Storage.getConversationHistory();

    /* Events */
    setupEventListeners();

    /* Welcome */
    addMessage('aria', '👋 Hello! I\'m ARIA — your Advanced Reasoning Intelligence Assistant.\n\nClick the glowing orb, press Space, or type below to interact.\nSay "help" to see what I can do!');

    /* Refresh reminder sidebar */
    updateReminderList();
  }

  /* ─────────────────────────────────────────── */
  /*  Browser check                               */
  /* ─────────────────────────────────────────── */
  function checkBrowser() {
    const warn = document.getElementById('browser-warning');
    const isChrome = /Chrome/.test(navigator.userAgent) && !/Edg/.test(navigator.userAgent);
    const isEdge   = /Edg/.test(navigator.userAgent);
    if (!isChrome && !isEdge && warn) warn.style.display = 'flex';
  }

  /* ─────────────────────────────────────────── */
  /*  Event listeners                             */
  /* ─────────────────────────────────────────── */
  function setupEventListeners() {
    /* Orb + mic button */
    orb.addEventListener('click',    toggleListening);
    micBtn.addEventListener('click', toggleListening);

    /* Stop / Clear */
    document.getElementById('btn-stop').addEventListener('click',  () => ARIA.Speech.stopSpeaking());
    document.getElementById('btn-clear').addEventListener('click', clearConversation);

    /* Text input */
    document.getElementById('btn-send').addEventListener('click', sendTextInput);
    textInput.addEventListener('keypress', e => { if (e.key === 'Enter') sendTextInput(); });

    /* Space bar shortcut */
    document.addEventListener('keydown', e => {
      if (e.code === 'Space' && document.activeElement !== textInput) {
        e.preventDefault();
        toggleListening();
      }
    });

    /* Quick-action buttons */
    document.querySelectorAll('.quick-btn').forEach(btn => {
      btn.addEventListener('click', () => processCommand(btn.dataset.command));
    });

    /* Settings */
    document.getElementById('btn-settings').addEventListener('click', openSettings);
    document.getElementById('close-settings').addEventListener('click', closeSettings);
    document.getElementById('save-settings').addEventListener('click', saveSettings);

    /* Sliders live labels */
    document.getElementById('speech-rate').addEventListener('input', e => {
      document.getElementById('rate-val').textContent = parseFloat(e.target.value).toFixed(1);
    });
    document.getElementById('speech-pitch').addEventListener('input', e => {
      document.getElementById('pitch-val').textContent = parseFloat(e.target.value).toFixed(1);
    });

    /* Custom commands */
    document.getElementById('add-cmd-btn').addEventListener('click', addCustomCommand);

    /* Email modal */
    document.getElementById('close-email').addEventListener('click',    closeEmailModal);
    document.getElementById('cancel-email-btn').addEventListener('click', closeEmailModal);
    document.getElementById('send-email-btn').addEventListener('click',  sendEmail);

    /* Reminder modal */
    document.getElementById('close-reminder').addEventListener('click',    closeReminderModal);
    document.getElementById('cancel-reminder-btn').addEventListener('click', closeReminderModal);
    document.getElementById('save-reminder-btn').addEventListener('click',   saveReminder);

    /* Close modals on overlay click */
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
      overlay.addEventListener('click', e => {
        if (e.target === overlay) overlay.classList.remove('active');
      });
    });
  }

  /* ─────────────────────────────────────────── */
  /*  Listening control                           */
  /* ─────────────────────────────────────────── */
  function toggleListening() {
    if (!ARIA.Speech.isSupported()) {
      showToast('Speech Recognition requires Chrome or Edge.', 'error');
      return;
    }
    if (appState === 'listening') ARIA.Speech.stopListening();
    else if (appState === 'idle') ARIA.Speech.startListening();
  }

  function onSpeechResult(transcript, isFinal) {
    if (isFinal) {
      interimText.textContent = '';
      processCommand(transcript);
    } else {
      interimText.textContent = transcript;
    }
  }

  /* ─────────────────────────────────────────── */
  /*  State machine                               */
  /* ─────────────────────────────────────────── */
  function onStateChange(newState, errMsg) {
    appState = newState;

    const states = {
      listening:  { status: '🎙️ Listening… speak now',      orbClass: 'listening',  icon: 'fa-microphone',   wave: true,  mic: true  },
      speaking:   { status: '🔊 ARIA is responding…',        orbClass: 'speaking',   icon: 'fa-volume-up',    wave: true,  mic: false },
      processing: { status: '⚡ Processing your request…',   orbClass: '',           icon: 'fa-spinner fa-spin', wave: false, mic: false },
      idle:       { status: 'Click the orb or press Space to speak', orbClass: '', icon: 'fa-microphone', wave: false, mic: false },
      error:      { status: `⚠️ Error: ${errMsg || 'unknown'}`, orbClass: '', icon: 'fa-microphone', wave: false, mic: false },
    };

    const s = states[newState] || states.idle;
    statusText.textContent = s.status;
    orb.className   = 'orb' + (s.orbClass ? ` ${s.orbClass}` : '');
    orbIcon.className = `fas ${s.icon}`;
    waveform.classList.toggle('active', s.wave);
    micBtn.classList.toggle('active', s.mic);
    micIcon.className = `fas fa-microphone`;
    if (!s.wave) interimText.textContent = '';
  }

  /* ─────────────────────────────────────────── */
  /*  Core command processor                      */
  /* ─────────────────────────────────────────── */
  async function processCommand(text) {
    if (!text || !text.trim()) return;

    addMessage('user', text.trim());
    onStateChange('processing');

    try {
      const nlpResult = ARIA.NLP.detect(text);
      const response  = await ARIA.Commands.execute(text, nlpResult);

      addMessage('aria', response.text, response.type);
      ARIA.Speech.speak(response.text, () => onStateChange('idle'));

      /* Persist */
      conversationHistory.push(
        { role: 'user', text, ts: Date.now() },
        { role: 'aria', text: response.text, type: response.type, ts: Date.now() }
      );
      ARIA.Storage.saveConversationHistory(conversationHistory);
    } catch(err) {
      const errText = `Something went wrong: ${err.message}`;
      addMessage('aria', errText, 'error');
      ARIA.Speech.speak('Sorry, something went wrong.');
      onStateChange('idle');
    }

    updateReminderList();
  }

  /* ─────────────────────────────────────────── */
  /*  Conversation rendering                      */
  /* ─────────────────────────────────────────── */
  function addMessage(role, text, type = '') {
    const wrap = document.createElement('div');
    wrap.className = `message message-${role}${type ? ' msg-' + type : ''}`;

    const avatarHtml = `<div class="msg-avatar"><i class="fas ${role === 'aria' ? 'fa-robot' : 'fa-user'}"></i></div>`;
    const time = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    wrap.innerHTML = `
      ${role === 'aria' ? avatarHtml : ''}
      <div class="msg-bubble">
        <div class="msg-text">${escapeHtml(text).replace(/\n/g, '<br>')}</div>
        <div class="msg-time">${time}</div>
      </div>
      ${role === 'user' ? avatarHtml : ''}
    `;

    convInner.appendChild(wrap);
    requestAnimationFrame(() => wrap.classList.add('visible'));
    convInner.parentElement.scrollTop = convInner.scrollHeight;
  }

  function escapeHtml(str) {
    return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function clearConversation() {
    convInner.innerHTML = '';
    conversationHistory = [];
    ARIA.Storage.clearHistory();
    addMessage('aria', 'Conversation cleared! How can I help you?');
  }

  function sendTextInput() {
    const t = textInput.value.trim();
    if (t) { textInput.value = ''; processCommand(t); }
  }

  /* ─────────────────────────────────────────── */
  /*  Sidebar: Reminders                          */
  /* ─────────────────────────────────────────── */
  function updateReminderList() {
    const container = document.getElementById('reminder-list');
    if (!container) return;

    const now    = Date.now();
    const active = ARIA.Storage.getReminders().filter(r => r.time > now);

    if (!active.length) {
      container.innerHTML = '<p class="empty-text">No active reminders</p>';
      return;
    }

    container.innerHTML = active.map(r => `
      <div class="reminder-item">
        <i class="fas fa-bell reminder-icon"></i>
        <div class="reminder-info">
          <span class="reminder-msg">${escapeHtml(r.message)}</span>
          <span class="reminder-time">${new Date(r.time).toLocaleString()}</span>
        </div>
      </div>
    `).join('');
  }

  /* ─────────────────────────────────────────── */
  /*  Settings modal                              */
  /* ─────────────────────────────────────────── */
  function openSettings() {
    const s = ARIA.Storage.getSettings();
    document.getElementById('speech-rate').value  = s.rate  || 1;
    document.getElementById('rate-val').textContent  = (s.rate  || 1).toFixed(1);
    document.getElementById('speech-pitch').value = s.pitch || 1;
    document.getElementById('pitch-val').textContent = (s.pitch || 1).toFixed(1);
    document.getElementById('default-city').value  = s.defaultCity     || '';
    document.getElementById('emailjs-service').value = s.emailjsService || '';
    document.getElementById('emailjs-template').value= s.emailjsTemplate|| '';
    document.getElementById('emailjs-key').value   = s.emailjsKey      || '';
    renderCustomCommands();
    document.getElementById('settings-modal').classList.add('active');
  }

  function closeSettings() { document.getElementById('settings-modal').classList.remove('active'); }

  function saveSettings() {
    const s = {
      voiceName:       document.getElementById('voice-select').value,
      rate:            parseFloat(document.getElementById('speech-rate').value),
      pitch:           parseFloat(document.getElementById('speech-pitch').value),
      defaultCity:     document.getElementById('default-city').value.trim() || 'London',
      emailjsService:  document.getElementById('emailjs-service').value.trim(),
      emailjsTemplate: document.getElementById('emailjs-template').value.trim(),
      emailjsKey:      document.getElementById('emailjs-key').value.trim(),
    };
    ARIA.Storage.saveSettings(s);
    ARIA.Email.initEmailJS();
    closeSettings();
    showToast('Settings saved!');
  }

  /* Custom commands */
  function renderCustomCommands() {
    const container = document.getElementById('custom-commands-list');
    const cmds = ARIA.Storage.getCustomCommands();
    if (!cmds.length) {
      container.innerHTML = '<p style="color:rgba(255,255,255,0.3);font-size:0.82rem;">No custom commands yet.</p>';
      return;
    }
    container.innerHTML = cmds.map((cmd, i) => `
      <div class="custom-cmd-item">
        <span class="cmd-trigger">"${escapeHtml(cmd.trigger)}"</span>
        <span class="cmd-arrow">→</span>
        <span class="cmd-response">${escapeHtml(cmd.response)}</span>
        <button class="cmd-delete" onclick="ARIA.App.deleteCustomCommand(${i})">
          <i class="fas fa-trash-alt"></i>
        </button>
      </div>
    `).join('');
  }

  function addCustomCommand() {
    const trigger  = document.getElementById('cmd-trigger').value.trim();
    const response = document.getElementById('cmd-response').value.trim();
    if (!trigger || !response) { showToast('Fill in both trigger and response.', 'error'); return; }

    const cmds = ARIA.Storage.getCustomCommands();
    cmds.push({ trigger, response });
    ARIA.Storage.saveCustomCommands(cmds);
    document.getElementById('cmd-trigger').value  = '';
    document.getElementById('cmd-response').value = '';
    renderCustomCommands();
    showToast('Custom command added!');
  }

  function deleteCustomCommand(index) {
    const cmds = ARIA.Storage.getCustomCommands();
    cmds.splice(index, 1);
    ARIA.Storage.saveCustomCommands(cmds);
    renderCustomCommands();
  }

  /* ─────────────────────────────────────────── */
  /*  Email modal                                 */
  /* ─────────────────────────────────────────── */
  function openEmailModal()  { document.getElementById('email-modal').classList.add('active'); }
  function closeEmailModal() { document.getElementById('email-modal').classList.remove('active'); }

  async function sendEmail() {
    const to      = document.getElementById('email-to').value.trim();
    const subject = document.getElementById('email-subject').value.trim();
    const body    = document.getElementById('email-body').value.trim();

    if (!to || !subject || !body) { showToast('Please fill all fields.', 'error'); return; }

    try {
      await ARIA.Email.send(to, subject, body);
      closeEmailModal();
      addMessage('aria', `✅ Email sent successfully to ${to}!`, 'success');
      ARIA.Speech.speak(`Email sent successfully to ${to}`);
      showToast('Email sent!');
    } catch(e) {
      showToast(e.message || 'Failed to send email.', 'error');
    }
  }

  /* ─────────────────────────────────────────── */
  /*  Reminder modal                              */
  /* ─────────────────────────────────────────── */
  function openReminderModal()  { document.getElementById('reminder-modal').classList.add('active'); }
  function closeReminderModal() { document.getElementById('reminder-modal').classList.remove('active'); }

  function saveReminder() {
    const msg  = document.getElementById('reminder-msg').value.trim();
    const time = document.getElementById('reminder-time').value;
    if (!msg || !time) { showToast('Fill in message and time.', 'error'); return; }

    const dt    = new Date(time);
    const delay = dt.getTime() - Date.now();
    if (delay <= 0) { showToast('Please choose a future date/time.', 'error'); return; }

    ARIA.Reminders.setTimer(msg, delay, time);
    closeReminderModal();
    document.getElementById('reminder-msg').value  = '';
    document.getElementById('reminder-time').value = '';

    addMessage('aria', `✅ Reminder set for ${dt.toLocaleString()}!`, 'success');
    ARIA.Speech.speak(`Reminder set for ${dt.toLocaleTimeString()}`);
    updateReminderList();
    showToast('Reminder saved!');
  }

  /* ─────────────────────────────────────────── */
  /*  Toast                                       */
  /* ─────────────────────────────────────────── */
  function showToast(message, type = 'info') {
    const toast   = document.getElementById('toast');
    const toastMsg= document.getElementById('toast-msg');
    const icon    = document.getElementById('toast-icon');
    toastMsg.textContent = message;
    toast.className = `toast toast-${type} show`;
    icon.className  = type === 'error' ? 'fas fa-exclamation-circle' : type === 'info' ? 'fas fa-info-circle' : 'fas fa-check-circle';
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove('show'), 3500);
  }

  return {
    init, processCommand, addMessage, updateReminderList,
    openEmailModal, closeEmailModal,
    openReminderModal, closeReminderModal,
    addCustomCommand, deleteCustomCommand,
    showToast,
  };
})();

/* Bootstrap */
document.addEventListener('DOMContentLoaded', () => ARIA.App.init());
