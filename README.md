# WeatherNow: City Weather Dashboard

A responsive weather dashboard built with vanilla JavaScript and the free [Open-Meteo APIs](https://open-meteo.com/).

**Live app:** https://kofi-kakah.github.io/weather-dashboard/

## Features

- Search cities and view current conditions plus a seven-day forecast.
- Save favourite cities, load them in one click, and remove them. Saved cities persist in localStorage.
- Restore the most recently viewed city and chosen Celsius or Fahrenheit unit.
- Responsive layout sized for mobile, with keyboard accessible controls and visible focus states.
- Clear loading, empty search, not found, and connection error messages.

## Run locally

Open `index.html` in a browser. City search requires an internet connection; the dashboard starts with sample weather for Monrovia.

## Data sources

- [Open-Meteo geocoding API](https://geocoding-api.open-meteo.com/v1/search)
- [Open-Meteo forecast API](https://api.open-meteo.com/v1/forecast)
