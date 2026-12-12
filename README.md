# WeatherNow: City Weather Dashboard

A live weather dashboard powered by the Open-Meteo API, with Celsius/Fahrenheit conversion and city search.

## What's included
- Live city search through Open-Meteo geocoding and forecast APIs
- Loading, city-not-found, and network error states
- Search button disabled while a request is in progress
- Current-weather card (city, temperature, conditions, wind, humidity)
- Seven forecast cards created from live daily weather data
- Celsius/Fahrenheit toggle (live values remain stored in Celsius)
- Accessible search form with empty-input validation

## Run it
Open `index.html` in your browser.

## Data source
The app uses:
- `https://geocoding-api.open-meteo.com/v1/search` to convert a city name into coordinates
- `https://api.open-meteo.com/v1/forecast` to retrieve current weather and a seven-day forecast
