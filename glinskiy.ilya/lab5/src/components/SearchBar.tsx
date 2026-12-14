import type {FormEvent} from 'react';

interface Props {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
}

export function SearchBar({value, onChange, onSubmit}: Props) {
  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSubmit();
  };
  return (
    <form className="search" onSubmit={handleSubmit}>
      <input
        data-testid="weather-city"
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Введите город..."
      />
      <button data-testid="weather-submit" type="submit">
        Показать
      </button>
    </form>
  );
}
