import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import './styles.css';

const storageKey = 'mazitov.vladislav.lab5.transactions';
const categories = {
  expense: ['Продукты', 'Транспорт', 'Жильё', 'Здоровье', 'Досуг', 'Другое'],
  income: ['Зарплата', 'Подработка', 'Подарок', 'Другое'],
};
const currency = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
});
const dateFormat = new Intl.DateTimeFormat('ru-RU', {dateStyle: 'medium'});

function money(cents) {
  return currency.format(cents / 100);
}

function loadTransactions() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function TransactionForm({onAdd}) {
  const [type, setType] = useState('expense');
  const [error, setError] = useState('');

  function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const description = data.get('description').trim();
    const amount = Math.round(Number(data.get('amount')) * 100);

    if (!description || !Number.isSafeInteger(amount) || amount <= 0) {
      setError('Введите описание и положительную сумму.');
      return;
    }

    try {
      onAdd({
        id: crypto.randomUUID(),
        description,
        amount,
        type,
        category: data.get('category'),
        date: new Date().toISOString(),
      });
    } catch {
      setError('Не удалось сохранить операцию. Попробуйте ещё раз.');
      return;
    }

    setError('');
    form.reset();
    setType('expense');
  }

  return (
    <section className="panel" aria-labelledby="form-title">
      <h2 id="form-title">Новая операция</h2>
      <form onSubmit={submit}>
        <label>
          Тип операции
          <select
            name="type"
            data-testid="transaction-type"
            value={type}
            onChange={(event) => setType(event.target.value)}
          >
            <option value="expense">Расход</option>
            <option value="income">Доход</option>
          </select>
        </label>
        <label>
          Описание
          <input
            name="description"
            type="text"
            placeholder="Например, продукты"
            maxLength={100}
            data-testid="transaction-description"
            required
          />
        </label>
        <label>
          Сумма, ₽
          <input
            name="amount"
            type="number"
            min="0.01"
            max="999999999.99"
            step="0.01"
            placeholder="0,00"
            data-testid="transaction-amount"
            required
          />
        </label>
        <label>
          Категория
          <select key={type} name="category" data-testid="transaction-category">
            {categories[type].map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </label>
        <button type="submit" data-testid="transaction-add">
          Добавить операцию
        </button>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
      </form>
    </section>
  );
}

function ChartBar({label, amount, max, kind}) {
  return (
    <div className="chart-row">
      <span>{label}</span>
      <strong>{money(amount)}</strong>
      <progress
        className={kind}
        aria-label={label}
        aria-valuetext={money(amount)}
        value={amount}
        max={max}
      />
    </div>
  );
}

function FinanceChart({income, expenses, expenseCategories}) {
  const max = Math.max(income, expenses, 1);

  return (
    <section
      className="panel"
      aria-labelledby="chart-title"
      data-testid="finance-chart"
    >
      <h2 id="chart-title">Доходы и расходы</h2>
      <div className="chart">
        <ChartBar label="Доходы" amount={income} max={max} kind="income" />
        <ChartBar label="Расходы" amount={expenses} max={max} kind="expense" />
      </div>
      <h3>Расходы по категориям</h3>
      {expenseCategories.size === 0 ? (
        <p className="muted">
          Добавьте расход, чтобы увидеть его на диаграмме.
        </p>
      ) : (
        <div className="chart">
          {[...expenseCategories].map(([category, amount]) => (
            <ChartBar
              key={category}
              label={category}
              amount={amount}
              max={expenses}
              kind="expense"
            />
          ))}
        </div>
      )}
    </section>
  );
}

function TransactionHistory({transactions}) {
  return (
    <section className="panel" aria-labelledby="history-title">
      <h2 id="history-title">История операций</h2>
      {transactions.length === 0 && <p className="muted">Операций пока нет.</p>}
      <ul className="history" data-testid="transaction-history">
        {transactions.map(({id, description, amount, type, category, date}) => (
          <li key={id} data-testid="transaction-item">
            <div>
              <strong>{description}</strong>
              <p className="muted">
                {category} ·{' '}
                <time dateTime={date}>{dateFormat.format(new Date(date))}</time>
              </p>
            </div>
            <strong className={type}>
              {type === 'income' ? '+' : '−'}
              {money(amount)}
            </strong>
          </li>
        ))}
      </ul>
    </section>
  );
}

function App() {
  const [transactions, setTransactions] = useState(loadTransactions);
  let income = 0;
  let expenses = 0;
  const expenseCategories = new Map();

  for (const {type, amount, category} of transactions) {
    if (type === 'income') {
      income += amount;
    } else {
      expenses += amount;
      expenseCategories.set(
        category,
        (expenseCategories.get(category) ?? 0) + amount,
      );
    }
  }

  function addTransaction(transaction) {
    const next = [transaction, ...transactions];
    localStorage.setItem(storageKey, JSON.stringify(next));
    setTransactions(next);
  }

  return (
    <>
      <header className="overview">
        <h1>Личные финансы</h1>
        <dl className="totals">
          <div>
            <dt>Баланс</dt>
            <dd>{money(income - expenses)}</dd>
          </div>
          <div>
            <dt>Доходы</dt>
            <dd>{money(income)}</dd>
          </div>
          <div>
            <dt>Расходы</dt>
            <dd>{money(expenses)}</dd>
          </div>
        </dl>
      </header>
      <div className="dashboard">
        <TransactionForm onAdd={addTransaction} />
        <div className="reports">
          <FinanceChart
            income={income}
            expenses={expenses}
            expenseCategories={expenseCategories}
          />
          <TransactionHistory transactions={transactions} />
        </div>
      </div>
    </>
  );
}

createRoot(document.querySelector('[data-testid="app"]')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
