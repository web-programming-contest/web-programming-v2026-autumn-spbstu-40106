const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

export interface City {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  admin1?: string;
}

export interface CurrentWeather {
  temperature: number;
  apparent_temperature: number;
  humidity: number;
  wind_speed: number;
  weather_code: number;
  time: string;
}

export interface DailyForecast {
  time: string;
  weather_code: number;
  temperature_2m_max: number;
  temperature_2m_min: number;
  precipitation_probability_max: number;
}

export const MOCK_CITIES: City[] = [
  {
    id: 498817,
    name: 'Санкт-Петербург',
    latitude: 59.9343,
    longitude: 30.3351,
    country: 'Россия',
    admin1: 'Санкт-Петербург',
  },
  {
    id: 524901,
    name: 'Москва',
    latitude: 55.7558,
    longitude: 37.6173,
    country: 'Россия',
    admin1: 'Москва',
  },
  {
    id: 1496747,
    name: 'Новосибирск',
    latitude: 55.0415,
    longitude: 82.9346,
    country: 'Россия',
    admin1: 'Новосибирская область',
  },
  {
    id: 501175,
    name: 'Казань',
    latitude: 55.7887,
    longitude: 49.1221,
    country: 'Россия',
    admin1: 'Татарстан',
  },
  {
    id: 5601538,
    name: 'London',
    latitude: 51.5074,
    longitude: -0.1278,
    country: 'United Kingdom',
  },
  {
    id: 2988507,
    name: 'Paris',
    latitude: 48.8566,
    longitude: 2.3522,
    country: 'France',
  },
];

function isOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function mockWeather(lat: number, days: number) {
  const seed = Math.abs(Math.round(lat * 10)) % 100;
  const baseTemp = 10 + (seed % 15);
  const now = new Date();
  const current: CurrentWeather = {
    temperature: baseTemp,
    apparent_temperature: baseTemp - 1,
    humidity: 50 + (seed % 30),
    wind_speed: 5 + (seed % 10),
    weather_code: 2,
    time: now.toISOString(),
  };
  const daily: DailyForecast[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() + i);
    daily.push({
      time: d.toISOString().slice(0, 10),
      weather_code: 2,
      temperature_2m_max: baseTemp + 3 + i,
      temperature_2m_min: baseTemp - 5 + i,
      precipitation_probability_max: (seed + i * 5) % 100,
    });
  }
  return {current, daily};
}

export async function resolveCity(name: string): Promise<City | null> {
  const q = name.trim().toLowerCase();
  if (!q) {
    return null;
  }

  if (isOffline()) {
    return (
      MOCK_CITIES.find((c) => c.name.toLowerCase() === q) ??
      MOCK_CITIES.find((c) => c.name.toLowerCase().includes(q)) ??
      null
    );
  }
  const results = await searchCities(name);
  return results[0] ?? null;
}

export async function searchCities(query: string): Promise<City[]> {
  if (isOffline()) {
    const q = query.trim().toLowerCase();
    return MOCK_CITIES.filter((c) => c.name.toLowerCase().includes(q));
  }

  const res = await fetch(
    `${GEO_URL}?name=${encodeURIComponent(query)}&count=5&language=ru&format=json`,
  );
  if (!res.ok) {
    throw new Error('Ошибка поиска города');
  }

  const data = await res.json();
  return data.results ?? [];
}

export async function fetchWeather(
  lat: number,
  lon: number,
  days: number,
): Promise<{current: CurrentWeather; daily: DailyForecast[]}> {
  if (isOffline()) {
    return mockWeather(lat, days);
  }

  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current:
      'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code',
    daily:
      'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    timezone: 'auto',
    forecast_days: String(days),
  });

  const res = await fetch(`${FORECAST_URL}?${params.toString()}`);
  if (!res.ok) {
    throw new Error('Ошибка загрузки погоды');
  }

  const data = await res.json();

  const current: CurrentWeather = {
    temperature: data.current.temperature_2m,
    apparent_temperature: data.current.apparent_temperature,
    humidity: data.current.relative_humidity_2m,
    wind_speed: data.current.wind_speed_10m,
    weather_code: data.current.weather_code,
    time: data.current.time,
  };

  const daily: DailyForecast[] = data.daily.time.map(
    (date: string, i: number) => ({
      time: date,
      weather_code: data.daily.weather_code[i],
      temperature_2m_max: data.daily.temperature_2m_max[i],
      temperature_2m_min: data.daily.temperature_2m_min[i],
      precipitation_probability_max:
        data.daily.precipitation_probability_max[i],
    }),
  );

  return {current, daily};
}
