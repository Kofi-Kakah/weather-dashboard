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
  const code = Number(condition);

  if (Number.isNaN(code)) {
    const emojis = {
      sunny: '☀️',
      cloudy: '☁️',
      rain: '🌧️',
      thunderstorm: '⛈️'
    };
    return emojis[String(condition).toLowerCase()] || '🌤️';
  }

  if (code === 0) return '☀️';
  if (code === 1) return '🌤️';
  if (code === 2) return '⛅';
  if (code === 3) return '☁️';
  if (code === 45 || code === 48) return '🌫️';
  if (code >= 51 && code <= 57) return '🌦️';
  if (code >= 61 && code <= 65) return '🌧️';
  if (code >= 66 && code <= 67) return '🌧️';
  if (code >= 71 && code <= 77) return '🌨️';
  if (code >= 80 && code <= 82) return '🌦️';
  if (code >= 85 && code <= 86) return '🌨️';
  if (code >= 95 && code <= 99) return '⛈️';
  return '🌤️';
}

function getWeatherDescription(code) {
  const descriptions = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Fog',
    48: 'Depositing rime fog',
    51: 'Light drizzle',
    53: 'Moderate drizzle',
    55: 'Dense drizzle',
    56: 'Light freezing drizzle',
    57: 'Dense freezing drizzle',
    61: 'Slight rain',
    63: 'Moderate rain',
    65: 'Heavy rain',
    66: 'Light freezing rain',
    67: 'Heavy freezing rain',
    71: 'Slight snow',
    73: 'Moderate snow',
    75: 'Heavy snow',
    77: 'Snow grains',
    80: 'Slight rain showers',
    81: 'Moderate rain showers',
    82: 'Heavy rain showers',
    85: 'Slight snow showers',
    86: 'Heavy snow showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with slight hail',
    99: 'Thunderstorm with heavy hail'
  };
  return descriptions[code] || 'Unknown conditions';
}

async function getCoordinates(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Geocoding request failed (${response.status})`);
  }
  const data = await response.json();
  console.log('Geocoding response:', data);
  return data;
}

async function getWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: 'temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min',
    timezone: 'auto'
  });
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  if (!response.ok) {
    throw new Error(`Weather request failed (${response.status})`);
  }
  const data = await response.json();
  console.log('Weather response:', data);
  return data;
}

function formatCity(location) {
  const parts = [location.name];
  if (location.admin1 && location.admin1 !== location.name) parts.push(location.admin1);
  if (location.country_code) parts.push(location.country_code);
  return parts.join(', ');
}

function mapWeatherResponse(location, data) {
  const currentCode = data.current.weather_code;
  return {
    current: {
      city: formatCity(location),
      date: data.current.time,
      condition: currentCode,
      description: getWeatherDescription(currentCode),
      temperature: data.current.temperature_2m,
      feelsLike: data.current.apparent_temperature,
      windKph: data.current.wind_speed_10m,
      humidity: data.current.relative_humidity_2m
    },
    daily: data.daily.time.map((date, index) => ({
      date,
      condition: data.daily.weather_code[index],
      high: data.daily.temperature_2m_max[index],
      low: data.daily.temperature_2m_min[index]
    }))
  };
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

document.querySelector('#search-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const input = document.querySelector('#city-input');
  const message = document.querySelector('#search-message');
  const searchButton = document.querySelector('.search-button');
  const city = input.value.trim();

  if (!city) {
    message.textContent = 'Enter a city name to search.';
    input.focus();
    return;
  }

  searchButton.disabled = true;
  message.textContent = 'Loading...';

  try {
    const geocoding = await getCoordinates(city);
    const location = geocoding.results && geocoding.results[0];

    if (!location) {
      message.textContent = 'City not found';
      return;
    }

    const weatherData = await getWeather(location.latitude, location.longitude);
    const liveWeather = mapWeatherResponse(location, weatherData);
    sampleWeather.current = liveWeather.current;
    sampleWeather.daily = liveWeather.daily;
    renderWeather();
    message.textContent = `Showing live weather for ${liveWeather.current.city}.`;
    input.value = '';
  } catch (error) {
    console.error(error);
    message.textContent = 'Could not load weather. Check your internet connection and try again.';
  } finally {
    searchButton.disabled = false;
  }
});

renderWeather();
