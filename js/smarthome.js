/* ─────────────────────────────────────────────
   ARIA Smart Home Module
   Simulated smart home device control
   ───────────────────────────────────────────── */
window.ARIA = window.ARIA || {};

ARIA.SmartHome = (() => {
  const DEFAULTS = [
    { id: 'living-lights', name: 'Living Room Lights', icon: 'fa-lightbulb', type: 'light',  state: false, keywords: ['living room lights','living room','main lights','all lights'] },
    { id: 'bedroom-lights',name: 'Bedroom Lights',     icon: 'fa-lightbulb', type: 'light',  state: false, keywords: ['bedroom lights','bedroom'] },
    { id: 'kitchen-lights',name: 'Kitchen Lights',     icon: 'fa-lightbulb', type: 'light',  state: true,  keywords: ['kitchen lights','kitchen'] },
    { id: 'bathroom-lights',name: 'Bathroom Lights',   icon: 'fa-lightbulb', type: 'light',  state: false, keywords: ['bathroom lights','bathroom'] },
    { id: 'fan',            name: 'Ceiling Fan',        icon: 'fa-fan',       type: 'fan',    state: false, keywords: ['fan','ceiling fan'] },
    { id: 'ac',             name: 'Air Conditioner',    icon: 'fa-snowflake', type: 'ac',     state: false, keywords: ['air conditioner','ac','aircon','a/c'] },
    { id: 'tv',             name: 'Smart TV',           icon: 'fa-tv',        type: 'tv',     state: false, keywords: ['tv','television','smart tv'] },
    { id: 'front-door',     name: 'Front Door Lock',    icon: 'fa-lock',      type: 'lock',   state: true,  keywords: ['door lock','front door','lock'] },
    { id: 'garage',         name: 'Garage Door',        icon: 'fa-warehouse', type: 'garage', state: false, keywords: ['garage door','garage'] },
  ];

  let devices = [];

  function init() {
    devices = ARIA.Storage.getDevices() || JSON.parse(JSON.stringify(DEFAULTS));
    renderDeviceList();
  }

  function renderDeviceList() {
    const container = document.getElementById('device-list');
    if (!container) return;

    container.innerHTML = devices.map(d => `
      <div class="device-item" id="dev-${d.id}">
        <div class="device-info">
          <i class="fas ${d.icon} device-icon ${d.state ? 'on' : 'off'}"></i>
          <span class="device-name">${d.name}</span>
        </div>
        <button class="device-toggle ${d.state ? 'on' : 'off'}"
                onclick="ARIA.SmartHome.toggle('${d.id}')"
                title="${d.state ? 'Turn Off' : 'Turn On'}">
          <i class="fas fa-power-off"></i>
        </button>
      </div>
    `).join('');
  }

  function toggle(deviceId) {
    const d = devices.find(x => x.id === deviceId);
    if (d) {
      d.state = !d.state;
      save();
      renderDeviceList();
    }
  }

  function control(deviceKeyword, action) {
    const kw    = (deviceKeyword || '').toLowerCase();
    const isOn  = (action === 'on');
    const matched = [];

    /* "all lights" shortcut */
    if (kw.includes('all lights') || kw.includes('lights') && !kw.includes('bedroom') && !kw.includes('kitchen') && !kw.includes('bathroom') && !kw.includes('living')) {
      devices.filter(d => d.type === 'light').forEach(d => { d.state = isOn; matched.push(d.name); });
    } else {
      /* Match by keywords */
      for (const d of devices) {
        if (d.keywords.some(k => kw.includes(k))) {
          d.state = isOn;
          matched.push(d.name);
          break;
        }
      }
    }

    if (!matched.length) {
      return `I couldn't find a device matching "${deviceKeyword}". Try "turn on the living room lights" or "turn off the fan".`;
    }

    save();
    renderDeviceList();
    const icon = isOn ? '✅' : '🔴';
    return `${icon} ${matched.join(', ')} turned ${action}!`;
  }

  function getStatus() {
    const on  = devices.filter(d =>  d.state).map(d => d.name);
    const off = devices.filter(d => !d.state).map(d => d.name);
    return (
      `🏠 Smart Home Status:\n` +
      `• ON  (${on.length}): ${on.join(', ') || 'None'}\n` +
      `• OFF (${off.length}): ${off.join(', ') || 'None'}`
    );
  }

  function save() { ARIA.Storage.saveDevices(devices); }

  return { init, toggle, control, getStatus, renderDeviceList };
})();
