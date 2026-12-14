import {useState, useEffect, useCallback} from 'react';
import {
  fetchWeather,
  type City,
  type CurrentWeather,
  type DailyForecast,
} from '../api/weather';

export function useWeather(city: City, days: number) {
  const [current, setCurrent] = useState<CurrentWeather | null>(null);
  const [daily, setDaily] = useState<DailyForecast[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchWeather(city.latitude, city.longitude, days);
      setCurrent(data.current);
      setDaily(data.daily);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Неизвестная ошибка');
    } finally {
      setLoading(false);
    }
  }, [city.latitude, city.longitude, days]);

  useEffect(() => {
    load();
  }, [load]);

  return {current, daily, loading, error, reload: load};
}
