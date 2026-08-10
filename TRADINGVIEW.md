# Adding TradingView Advanced Charts

This gets you the full drawing toolbar, 100+ indicators, and saved layouts.
The datafeed adapter is already written ([src/tv/datafeed.ts](src/tv/datafeed.ts))
and serves the same real Dukascopy candles as the rest of the app — so once the
library is in place, wiring it up is small.

## Why I couldn't just install it

The library is **not on npm and not public**. TradingView distributes it through
a private GitHub repo you get invited to after agreeing to their license. Only
you (as the account holder) can do that; I can't obtain it for you.

## Step 1 — Request access

1. Go to the [Advanced Charts page](https://www.tradingview.com/advanced-charts/)
   and submit the access request form.
2. Agree to the license. **Read the paywall clause carefully** — the license
   restricts use behind a paywall, and Pro/Elite are paid tiers. Confirm your
   setup is allowed, or ask their team, before you build on it.
3. They email a GitHub invite to the private `charting_library` repo. Approval
   can take days.

## Step 2 — Get the files in

Once you have repo access, add it to `package.json` (requires your git client to
be authenticated with GitHub over SSH):

```jsonc
"dependencies": {
  "charting_library": "git+ssh://git@github.com:tradingview/charting_library.git#semver:^29.0.0"
}
```

Then `npm install`. Alternatively, clone the repo and copy its
`charting_library/` folder into `public/` and serve it statically.

> **Deploy note:** the license prohibits putting the library in a *public* repo.
> Your current GitHub → Vercel flow must use a **private** repo, or a build step
> that pulls the library from TradingView's repo at deploy time.

## Step 3 — Drop in the container

The datafeed is done. Add this component (it's kept here rather than in `src/`
so a missing library import can't break the build before you've installed it):

```tsx
// src/tv/TVChart.tsx
import { useEffect, useRef } from 'react'
import { widget, type IChartingLibraryWidget } from 'charting_library'
import { createDatafeed } from './datafeed'
import { useMarketStore } from '../store/marketStore'

export default function TVChart() {
  const containerRef = useRef<HTMLDivElement>(null)
  const widgetRef = useRef<IChartingLibraryWidget | null>(null)
  const symbol = useMarketStore((s) => s.selectedSymbol)

  useEffect(() => {
    if (!containerRef.current) return

    const tv = new widget({
      symbol,
      interval: '60',
      container: containerRef.current,
      datafeed: createDatafeed(),
      library_path: '/charting_library/', // where you served the files
      theme: 'dark',
      autosize: true,
      disabled_features: ['use_localstorage_for_settings'],
      overrides: {
        'paneProperties.background': '#0c0c0e',
        'paneProperties.backgroundType': 'solid',
      },
    })
    widgetRef.current = tv

    return () => {
      tv.remove()
      widgetRef.current = null
    }
  }, [symbol])

  return <div ref={containerRef} className="chart-container" />
}
```

Then in [src/pages/ReplayPage.tsx](src/pages/ReplayPage.tsx), swap `<ChartView />`
for `<TVChart />`.

## Replay integration — decide later

Advanced Charts has its own built-in **Replay** mode, which overlaps with our
custom bar-by-bar engine. Two options once it's running:

- **Use the library's native replay** and let our trade/journal logic read the
  chart's current time. Less custom code; you adopt their UX.
- **Keep our replay** and cap `getBars` at the current replay index so the chart
  only ever shows revealed candles. Keeps your existing controls and hotkeys.

Can't be settled until the library renders, so I left the datafeed serving full
history — the simpler starting point.

## Meanwhile

`lightweight-charts` (also TradingView, open-source, no license hassle) is still
the active chart, and it now shows real data with entry/stop/target lines and
trade markers. There's no rush to switch unless you specifically need the drawing
toolbar.
