import type {CurrentWeather as Current} from '../api/weather';
import {getWeatherDescription} from '../utils/weatherCodes';

interface Props {
  data: Current;
  cityName: string;
}

export function CurrentWeather({data, cityName}: Props) {
  return (
    <section className="card" data-testid="weather-current">
      <h2 className="city">{cityName}</h2>
      <div className="current">
        <span className="temp">{Math.round(data.temperature)}°</span>
        <span className="cond">{getWeatherDescription(data.weather_code)}</span>
      </div>
      <div className="metrics">
        <div>
          <p className="label">Ощущается</p>
          <p className="value">{Math.round(data.apparent_temperature)}°</p>
        </div>
        <div>
          <p className="label">Влажность</p>
          <p className="value">{data.humidity}%</p>
        </div>
        <div>
          <p className="label">Ветер</p>
          <p className="value">{Math.round(data.wind_speed)} км/ч</p>
        </div>
      </div>
    </section>
  );
}
