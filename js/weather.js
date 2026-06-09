/* ─────────────────────────────────────────────
   ARIA Weather Module
   Uses Open-Meteo (free, no API key required)
   ───────────────────────────────────────────── */
window.ARIA = window.ARIA || {};

ARIA.Weather = (() => {
  const CODES = {
    0:  { d:'Clear sky',           i:'☀️' },
    1:  { d:'Mainly clear',        i:'🌤️' },
    2:  { d:'Partly cloudy',       i:'⛅' },
    3:  { d:'Overcast',            i:'☁️' },
    45: { d:'Foggy',               i:'🌫️' },
    48: { d:'Rime fog',            i:'🌫️' },
    51: { d:'Light drizzle',       i:'🌦️' },
    53: { d:'Moderate drizzle',    i:'🌦️' },
    55: { d:'Dense drizzle',       i:'🌧️' },
    61: { d:'Slight rain',         i:'🌧️' },
    63: { d:'Moderate rain',       i:'🌧️' },
    65: { d:'Heavy rain',          i:'⛈️' },
    71: { d:'Slight snow',         i:'🌨️' },
    73: { d:'Moderate snow',       i:'🌨️' },
    75: { d:'Heavy snow',          i:'❄️' },
    77: { d:'Snow grains',         i:'❄️' },
    80: { d:'Slight showers',      i:'🌦️' },
    81: { d:'Moderate showers',    i:'🌧️' },
    82: { d:'Violent showers',     i:'⛈️' },
    95: { d:'Thunderstorm',        i:'⛈️' },
    96: { d:'Thunderstorm + hail', i:'⛈️' },
    99: { d:'Heavy thunderstorm',  i:'🌩️' },
  };

  async function get(city) {
    /* Step 1 — Geocode */
    const geoRes  = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
    const geoData = await geoRes.json();

    if (!geoData.results || !geoData.results.length) throw new Error(`City "${city}" not found.`);

    const { latitude: lat, longitude: lon, name, country } = geoData.results[0];

    /* Step 2 — Fetch weather */
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}`
      + `&current=temperature_2m,apparent_temperature,weathercode,windspeed_10m,relativehumidity_2m,precipitation`
      + `&daily=temperature_2m_max,temperature_2m_min,weathercode`
      + `&timezone=auto&forecast_days=1`;

    const wRes  = await fetch(url);
    const wData = await wRes.json();

    const cur   = wData.current;
    const daily = wData.daily;
    const info  = CODES[cur.weathercode] || { d: 'Unknown', i: '🌡️' };

    return (
      `${info.i} Weather in ${name}, ${country}\n` +
      `• Condition: ${info.d}\n` +
      `• Temperature: ${Math.round(cur.temperature_2m)}°C  (feels like ${Math.round(cur.apparent_temperature)}°C)\n` +
      `• High / Low: ${Math.round(daily.temperature_2m_max[0])}°C / ${Math.round(daily.temperature_2m_min[0])}°C\n` +
      `• Humidity: ${cur.relativehumidity_2m}%\n` +
      `• Wind: ${Math.round(cur.windspeed_10m)} km/h\n` +
      `• Precipitation: ${cur.precipitation} mm`
    );
  }

  return { get };
})();
