const STORAGE = { cities: 'weathernow:cities', unit: 'weathernow:unit', last: 'weathernow:last-city' };
const sampleWeather = {
  current: { city: 'Monrovia, LR', date: new Date().toISOString(), condition: 'cloudy', description: 'Partly cloudy', temperature: 29, feelsLike: 32, windKph: 14, humidity: 78 },
  daily: [
    { date: '2026-12-10', condition: 'cloudy', high: 29, low: 23 }, { date: '2026-12-11', condition: 'rain', high: 27, low: 22 },
    { date: '2026-12-12', condition: 'rain', high: 26, low: 22 }, { date: '2026-12-13', condition: 'cloudy', high: 28, low: 23 },
    { date: '2026-12-14', condition: 'sunny', high: 31, low: 24 }, { date: '2026-12-15', condition: 'sunny', high: 32, low: 24 },
    { date: '2026-12-16', condition: 'thunderstorm', high: 28, low: 22 }
  ]
};
let unit = localStorage.getItem(STORAGE.unit) === 'F' ? 'F' : 'C';
let savedCities = readSavedCities();
let activeCity = null;
let requestId = 0;

function readSavedCities() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE.cities) || '[]');
    return Array.isArray(parsed) ? parsed.filter((city) => city && typeof city.name === 'string' && Number.isFinite(Number(city.latitude)) && Number.isFinite(Number(city.longitude))) : [];
  } catch { return []; }
}
function persist(key, value) { try { localStorage.setItem(key, value); } catch { /* Storage may be disabled. */ } }
function toFahrenheit(celsius) { return celsius * 9 / 5 + 32; }
const temperature = (celsius) => Math.round(unit === 'C' ? celsius : toFahrenheit(celsius));
function getWeatherEmoji(condition) {
  const emojis = { sunny: '☀️', cloudy: '☁️', rain: '🌧️', thunderstorm: '⛈️' };
  const code = Number(condition);
  if (Number.isNaN(code)) return emojis[String(condition).toLowerCase()] || '🌤️';
  if (code === 0) return '☀️'; if (code === 1) return '🌤️'; if (code === 2) return '⛅'; if (code === 3) return '☁️';
  if (code === 45 || code === 48) return '🌫️'; if (code >= 51 && code <= 57) return '🌦️'; if (code >= 61 && code <= 67) return '🌧️';
  if (code >= 71 && code <= 77) return '🌨️'; if (code >= 80 && code <= 82) return '🌦️'; if (code >= 85 && code <= 86) return '🌨️'; if (code >= 95) return '⛈️'; return '🌤️';
}
const descriptions = { 0:'Clear sky',1:'Mainly clear',2:'Partly cloudy',3:'Overcast',45:'Fog',48:'Depositing rime fog',51:'Light drizzle',53:'Moderate drizzle',55:'Dense drizzle',56:'Light freezing drizzle',57:'Dense freezing drizzle',61:'Slight rain',63:'Moderate rain',65:'Heavy rain',66:'Light freezing rain',67:'Heavy freezing rain',71:'Slight snow',73:'Moderate snow',75:'Heavy snow',77:'Snow grains',80:'Slight rain showers',81:'Moderate rain showers',82:'Heavy rain showers',85:'Slight snow showers',86:'Heavy snow showers',95:'Thunderstorm',96:'Thunderstorm with slight hail',99:'Thunderstorm with heavy hail' };
function getWeatherDescription(code) { return descriptions[code] || 'Unknown conditions'; }
async function getCoordinates(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
  const response = await fetch(url); if (!response.ok) throw new Error(`Geocoding request failed (${response.status})`); return response.json();
}
async function getWeather(lat, lon) {
  const params = new URLSearchParams({ latitude: lat, longitude: lon, current: 'temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m', daily: 'weather_code,temperature_2m_max,temperature_2m_min', timezone: 'auto' });
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`); if (!response.ok) throw new Error(`Weather request failed (${response.status})`); return response.json();
}
function formatCity(location) { return [location.name, location.admin1 && location.admin1 !== location.name ? location.admin1 : '', location.country_code || ''].filter(Boolean).join(', '); }
function mapWeatherResponse(location, data) {
  const code = data.current.weather_code;
  return { current: { city: formatCity(location), date: data.current.time, condition: code, description: getWeatherDescription(code), temperature: data.current.temperature_2m, feelsLike: data.current.apparent_temperature, windKph: data.current.wind_speed_10m, humidity: data.current.relative_humidity_2m }, daily: data.daily.time.map((date, i) => ({ date, condition: data.daily.weather_code[i], high: data.daily.temperature_2m_max[i], low: data.daily.temperature_2m_min[i] })) };
}
function renderCurrent(data) {
  const date = new Date(data.date);
  document.querySelector('.current-city').textContent = data.city;
  document.querySelector('.current-date').textContent = date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
  const icon = document.querySelector('.current-icon'); icon.textContent = getWeatherEmoji(data.condition); icon.setAttribute('aria-label', data.description);
  document.querySelector('.current-temp').textContent = `${temperature(data.temperature)}°${unit}`;
  document.querySelector('.current-conditions').textContent = data.description;
  document.querySelector('.current-wind').textContent = `${Math.round(data.windKph)} km/h`;
  document.querySelector('.current-humidity').textContent = `${data.humidity}%`;
  document.querySelector('.current-feels').textContent = `${temperature(data.feelsLike)}°${unit}`;
  document.querySelector('#save-city').disabled = !activeCity || savedCities.some((city) => sameCity(city, activeCity));
  document.querySelector('#save-city').textContent = document.querySelector('#save-city').disabled ? '✓ Saved' : '☆ Save city';
}
function renderForecast(days) {
  document.querySelector('#forecast-list').replaceChildren(...days.map((day) => {
    const li = document.createElement('li'); li.className = 'forecast-card';
    const weekday = new Date(`${day.date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short' });
    li.innerHTML = `<p class="forecast-day"></p><span class="forecast-icon" aria-hidden="true"></span><p class="forecast-max"></p><p class="forecast-min"></p>`;
    li.querySelector('.forecast-day').textContent = weekday; li.querySelector('.forecast-icon').textContent = getWeatherEmoji(day.condition);
    li.querySelector('.forecast-max').textContent = `${temperature(day.high)}°`; li.querySelector('.forecast-min').textContent = `${temperature(day.low)}°`; return li;
  }));
}
function renderSavedCities() {
  const list = document.querySelector('#saved-list'); list.replaceChildren();
  document.querySelector('#saved-empty').hidden = savedCities.length > 0;
  savedCities.forEach((city) => {
    const li = document.createElement('li'); li.className = 'saved-item';
    const load = document.createElement('button'); load.type = 'button'; load.className = 'city-chip'; load.textContent = city.name; load.setAttribute('aria-label', `Load weather for ${city.name}`);
    load.addEventListener('click', () => loadCity(city));
    const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'remove-city'; remove.textContent = '×'; remove.setAttribute('aria-label', `Remove ${city.name} from saved cities`);
    remove.addEventListener('click', () => { savedCities = savedCities.filter((item) => !sameCity(item, city)); persist(STORAGE.cities, JSON.stringify(savedCities)); renderSavedCities(); renderCurrent(sampleWeather.current); });
    li.append(load, remove); list.append(li);
  });
}
function sameCity(a, b) { return Math.abs(Number(a.latitude) - Number(b.latitude)) < 0.01 && Math.abs(Number(a.longitude) - Number(b.longitude)) < 0.01; }
function renderWeather() {
  renderCurrent(sampleWeather.current); renderForecast(sampleWeather.daily);
  const toggle = document.querySelector('#unit-toggle'); toggle.textContent = unit === 'C' ? 'Show °F' : 'Show °C'; toggle.setAttribute('aria-label', `Switch to ${unit === 'C' ? 'Fahrenheit' : 'Celsius'}`);
}
async function loadCity(city) {
  const message = document.querySelector('#search-message'); const id = ++requestId;
  message.textContent = `Loading ${city.name}…`;
  try {
    const data = await getWeather(city.latitude, city.longitude); if (id !== requestId) return;
    const weather = mapWeatherResponse(city, data); sampleWeather.current = weather.current; sampleWeather.daily = weather.daily; activeCity = city;
    persist(STORAGE.last, JSON.stringify(city)); renderWeather(); message.textContent = `Showing live weather for ${city.name}.`;
  } catch (error) { console.error(error); message.textContent = 'Could not load weather. Check your connection and try again.'; }
}
document.querySelector('#unit-toggle').addEventListener('click', () => { unit = unit === 'C' ? 'F' : 'C'; persist(STORAGE.unit, unit); renderWeather(); });
document.querySelector('#save-city').addEventListener('click', () => {
  if (!activeCity || savedCities.some((city) => sameCity(city, activeCity))) return;
  savedCities.push(activeCity); persist(STORAGE.cities, JSON.stringify(savedCities)); renderSavedCities(); renderWeather();
  document.querySelector('#search-message').textContent = `${activeCity.name} saved.`;
});
document.querySelector('#search-form').addEventListener('submit', async (event) => {
  event.preventDefault(); const input = document.querySelector('#city-input'); const message = document.querySelector('#search-message');
  const button = document.querySelector('.search-button'); const cityName = input.value.trim();
  if (!cityName) { message.textContent = 'Enter a city name to search.'; input.focus(); return; }
  const id = ++requestId; button.disabled = true; message.textContent = 'Loading…';
  try {
    const geocoding = await getCoordinates(cityName); const location = geocoding.results && geocoding.results[0];
    if (id !== requestId) return;
    if (!location) { message.textContent = 'City not found. Check the spelling and try again.'; return; }
    const city = { name: formatCity(location), latitude: location.latitude, longitude: location.longitude, admin1: location.admin1, country_code: location.country_code };
    const weatherData = await getWeather(city.latitude, city.longitude); if (id !== requestId) return;
    const weather = mapWeatherResponse(city, weatherData); sampleWeather.current = weather.current; sampleWeather.daily = weather.daily; activeCity = city;
    persist(STORAGE.last, JSON.stringify(city)); renderWeather(); message.textContent = `Showing live weather for ${city.name}.`; input.value = '';
  } catch (error) { console.error(error); if (id === requestId) message.textContent = 'Could not load weather. Check your internet connection and try again.'; }
  finally { button.disabled = false; }
});
renderSavedCities(); renderWeather();
try { const lastCity = JSON.parse(localStorage.getItem(STORAGE.last) || 'null'); if (lastCity && Number.isFinite(Number(lastCity.latitude)) && Number.isFinite(Number(lastCity.longitude))) loadCity(lastCity); } catch { /* Ignore malformed previous search. */ }
