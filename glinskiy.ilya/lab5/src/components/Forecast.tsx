import type {DailyForecast} from '../api/weather';
import {getWeatherDescription} from '../utils/weatherCodes';

interface Props {
  data: DailyForecast[];
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('ru-RU', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function Forecast({data}: Props) {
  if (data.length === 0) {
    return null;
  }

  return (
    <section>
      <div className="forecast" data-testid="weather-forecast">
        {data.map((day) => (
          <div key={day.time} className="day">
            <p className="date">{formatDate(day.time)}</p>
            <p className="desc">{getWeatherDescription(day.weather_code)}</p>
            <p className="temps">
              <span className="max">{Math.round(day.temperature_2m_max)}°</span>
              <span className="min">{Math.round(day.temperature_2m_min)}°</span>
            </p>
            <p className="precip">💧 {day.precipitation_probability_max}%</p>
          </div>
        ))}
      </div>
    </section>
  );
}
