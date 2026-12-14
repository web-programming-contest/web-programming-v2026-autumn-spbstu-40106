import {useState} from 'react';
import {useWeather} from './hooks/useWeather';
import {SearchBar} from './components/SearchBar';
import {CurrentWeather} from './components/CurrentWeather';
import {Forecast} from './components/Forecast';
import {MOCK_CITIES, resolveCity, type City} from './api/weather';
import {} from './api/weather';
import './styles.css';

const DAY_OPTIONS = [1, 3, 7] as const;

export const App = () => {
  const [inputCity, setInputCity] = useState('');
  const [city, setCity] = useState<City>(MOCK_CITIES[0]);
  const [days, setDays] = useState<number>(3);
  const {current, daily, loading, error} = useWeather(city, days);

  const handleSubmit = async () => {
    const found = await resolveCity(inputCity);
    if (found) {
      setCity(found);
    }
  };

  return (
    <div className="app">
      <div className="container">
        <header className="header">
          <h1>Прогноз погоды</h1>
          <SearchBar
            value={inputCity}
            onChange={setInputCity}
            onSubmit={handleSubmit}
          />
        </header>

        {error && <div className="error">{error}</div>}
        {loading && <div className="loading">Загрузка...</div>}

        {current && !loading && (
          <CurrentWeather
            data={current}
            cityName={`${city.name}, ${city.country}`}
          />
        )}

        {!loading && daily.length > 0 && (
          <>
            <div className="interval">
              <span>Интервал:</span>
              {DAY_OPTIONS.map((d) => (
                <button
                  key={d}
                  onClick={() => setDays(d)}
                  className={days === d ? 'active' : ''}
                >
                  {d} {d === 1 ? 'день' : d === 3 ? 'дня' : 'дней'}
                </button>
              ))}
            </div>
            <Forecast data={daily} />
          </>
        )}
      </div>
    </div>
  );
};
