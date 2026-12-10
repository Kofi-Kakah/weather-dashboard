// Temperatures stay in Celsius; conversion happens only when the page renders.
const sampleWeather = {
  current: {
    city: 'Monrovia, LR',
    date: new Date().toISOString(),
    condition: 'cloudy',
    description: 'Partly cloudy',
    temperature: 29,
    feelsLike: 32,
    windKph: 14,
    humidity: 78
  },
  daily: [
    { date: '2026-12-10', condition: 'cloudy', high: 29, low: 23 },
    { date: '2026-12-11', condition: 'rain', high: 27, low: 22 },
    { date: '2026-12-12', condition: 'rain', high: 26, low: 22 },
    { date: '2026-12-13', condition: 'cloudy', high: 28, low: 23 },
    { date: '2026-12-14', condition: 'sunny', high: 31, low: 24 },
    { date: '2026-12-15', condition: 'sunny', high: 32, low: 24 },
    { date: '2026-12-16', condition: 'thunderstorm', high: 28, low: 22 }
  ]
};

let unit = 'C';

const temperature = (celsius) => Math.round(unit === 'C' ? celsius : toFahrenheit(celsius));

function toFahrenheit(celsius) {
  return celsius * 9 / 5 + 32;
}

function getWeatherEmoji(condition) {
  const emojis = {
    sunny: '☀️',
    cloudy: '☁️',
    rain: '🌧️',
    thunderstorm: '⛈️'
  };
  return emojis[String(condition).toLowerCase()] || '🌤️';
}

function renderCurrent(data) {
  const date = new Date(data.date);
  document.querySelector('.current-city').textContent = data.city;
  document.querySelector('.current-date').textContent = date.toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long'
  });

  const icon = document.querySelector('.current-icon');
  icon.textContent = getWeatherEmoji(data.condition);
  icon.setAttribute('aria-label', data.description);
  document.querySelector('.current-temp').textContent = `${temperature(data.temperature)}°${unit}`;
  document.querySelector('.current-conditions').textContent = data.description;
  document.querySelector('.current-wind').textContent = `${data.windKph} km/h`;
  document.querySelector('.current-humidity').textContent = `${data.humidity}%`;
  document.querySelector('.current-feels').textContent = `${temperature(data.feelsLike)}°${unit}`;
}

function renderForecast(days) {
  const forecastList = document.querySelector('#forecast-list');
  forecastList.innerHTML = days.map((day) => {
    const weekday = new Date(`${day.date}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'short' });
    const emoji = getWeatherEmoji(day.condition);
    return `
      <li class="forecast-card">
        <p class="forecast-day">${weekday}</p>
        <span class="forecast-icon" role="img" aria-label="${day.condition}">${emoji}</span>
        <p class="forecast-max">${temperature(day.high)}°</p>
        <p class="forecast-min">${temperature(day.low)}°</p>
      </li>`;
  }).join('');
}

function renderWeather() {
  renderCurrent(sampleWeather.current);
  renderForecast(sampleWeather.daily);
  const toggle = document.querySelector('#unit-toggle');
  toggle.textContent = unit === 'C' ? 'Show °F' : 'Show °C';
  toggle.setAttribute('aria-label', `Switch to ${unit === 'C' ? 'Fahrenheit' : 'Celsius'}`);
}

document.querySelector('#unit-toggle').addEventListener('click', () => {
  unit = unit === 'C' ? 'F' : 'C';
  renderWeather();
});

document.querySelector('#search-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const input = document.querySelector('#city-input');
  const message = document.querySelector('#search-message');
  const city = input.value.trim();

  if (!city) {
    message.textContent = 'Enter a city name to search.';
    input.focus();
    return;
  }

  sampleWeather.current.city = city;
  message.textContent = `Showing sample weather for ${city}.`;
  renderWeather();
  input.value = '';
});

renderWeather();
