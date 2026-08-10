# FRBacktest

A browser-based trading backtester and replay platform. Step through real
historical price data candle by candle, take trades as the market unfolds, and
review your performance — without risking anything.

## Features

- **Bar-by-bar replay** on real historical forex data (EURUSD, GBPUSD, USDJPY,
  BTCUSD), with play/pause, variable speed, and keyboard shortcuts.
- **Trading** with stop-loss / take-profit, live floating P&L, and automatic
  fills when price hits your levels — drawn on the chart with entry/SL/TP lines
  and per-trade markers.
- **Auto journal** — every closed trade is logged automatically. Tag setups,
  mistakes, and emotions afterwards, then see performance broken down by each.
- **Prop-firm challenge mode** — FTMO-style rules (profit target, daily loss,
  max drawdown) tracked live against your equity, with pass/fail.
- **Monte Carlo** projections that resample your own results to show the range
  of outcomes your edge can produce.
- **Statistics** — equity curve, win/loss, R-multiple distribution, and more.
- **Accounts and plans** — sign-up/login, free vs paid tiers, and an admin panel.

## Tech

- React + TypeScript + Vite
- [lightweight-charts](https://github.com/tradingview/lightweight-charts) for charting
- [Supabase](https://supabase.com) for auth and database
- Zustand for state, Recharts for analytics charts

## Running locally

```bash
npm install
npm run dev
```

The app needs a Supabase project for auth and data. Copy `.env.example` to
`.env.local` and fill in your project URL and anon key, then run the SQL in
`supabase/schema.sql` from the Supabase SQL editor. Full walkthrough in
[SETUP.md](SETUP.md).

## Market data

Real historical candles are downloaded from Dukascopy and stored in
`public/data/`. To refresh or extend the range:

```bash
npm run fetch-data
```

## More docs

- [SETUP.md](SETUP.md) — backend setup, step by step
- [DEPLOY.md](DEPLOY.md) — putting it online
- [TRADINGVIEW.md](TRADINGVIEW.md) — upgrading to TradingView Advanced Charts
