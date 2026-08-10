import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { PLANS, PLAN_ORDER } from '../config/plans'
import Icon, { type IconName } from '../components/ui/Icon'
import ChartMock from '../components/Landing/ChartMock'
import { AuthLoading } from '../components/Auth/RequireAuth'
import { useSiteSettings } from '../lib/siteSettings'
import usePageMeta from '../hooks/usePageMeta'

const FEATURES: { icon: IconName; title: string; body: string }[] = [
  {
    icon: 'replay',
    title: 'Bar-by-bar replay',
    body:
      'Step through history one candle at a time, or let it run at up to 50×. Jump to any point in the series and trade it as it unfolded.',
  },
  {
    icon: 'journal',
    title: 'Journal that fills itself',
    body:
      'Every trade you close is logged automatically — entry, exit, R multiple, duration. Tag the setup afterwards instead of interrupting your session.',
  },
  {
    icon: 'challenge',
    title: 'Prop-firm challenge mode',
    body:
      'Profit targets, daily loss limits, and max drawdown tracked live against your equity. Breach a rule and you fail, exactly like the real evaluation.',
  },
  {
    icon: 'stats',
    title: 'Find your actual edge',
    body:
      'Group performance by setup, mistake tag, emotion, or market. See which buckets pay and which quietly bleed you out.',
  },
  {
    icon: 'save',
    title: 'Sessions you can resume',
    body:
      'Save a run with its trades and replay position. Pick it back up tomorrow, or keep several strategies going side by side.',
  },
  {
    icon: 'flag',
    title: 'Risk defined up front',
    body:
      'Set stops and targets in pips and see the R:R before you commit. Positions close themselves when price reaches your level.',
  },
  {
    icon: 'radar',
    title: 'Market-wide signal scanner',
    body:
      'Scan every market at once — trend, momentum, and breakout bias with a single composite score. Re-run it over time and watch signals form and decay.',
  },
  {
    icon: 'briefcase',
    title: 'Portfolio backtests',
    body:
      'Run equal, minimum-variance, and risk-parity weightings across correlated markets. See returns, drawdown, and the correlation matrix side by side.',
  },
  {
    icon: 'trophy',
    title: 'Streaks, levels, and badges',
    body:
      'The tracker turns practice into momentum: XP for every trade, journal entry, and finished replay, plus badges for habits that pay off.',
  },
  {
    icon: 'sparkles',
    title: 'Insights from your own journal',
    body:
      'Patterns the AI would point out, computed locally from your entries: your best weekdays, setup edges, tilt patterns, and expectancy milestones.',
  },
]

const FAQS: { q: string; a: string }[] = [
  {
    q: 'What is FRBacktest and who is it for?',
    a:
      'FRBacktest is a replay and backtest platform for traders: you replay past market phases bar by bar, trade them as if live, and get an automatic journal of your trades. It works for beginners learning a strategy just as well as for experienced traders who want to prove their edge statistically.',
  },
  {
    q: 'Is it free to use?',
    a:
      'Getting started is free: unlimited replays and your journal are included. The Pro plan unlocks statistics, the scanner, and portfolio backtests; the Elite plan adds prop-firm challenge mode with strict risk tracking.',
  },
  {
    q: 'Do I need a real account or real money?',
    a:
      'No. You trade exclusively with virtual capital against historical data. No real orders are placed and no real losses can occur — you practise risk management in a safe environment.',
  },
  {
    q: 'How does prop-firm challenge mode work?',
    a:
      'You set up a challenge with a profit target, a daily loss limit, and a maximum drawdown. FRBacktest tracks your equity against these rules in real time and ends the challenge as soon as a rule is broken — exactly like a real prop-firm evaluation.',
  },
  {
    q: 'Which markets and symbols can I replay?',
    a:
      'You pick from a broad catalog of FX, index, commodity, and crypto markets. Historical data is loaded down to the intraday level, so you can replay real market phases — including news and volatility events — as they unfolded.',
  },
]

const CASE_STUDY = {
  headline: 'From intuition to a documented, repeatable process',
  person: 'Private trader, 4 years of experience, day and swing sessions',
  problem:
    'He knew his overall result, but not why. Winning months were followed by drawdowns he could not explain, and there was no data to tell him what was actually working.',
  approach:
    'For three months he ran every session in FRBacktest replay mode, let the auto-journal capture executions and tags, and used the weekly statistics views to compare setups, session times, and stop behaviour.',
  result: [
    'A documented playbook: only setups with a positive record across 30+ logged samples stayed in his plan',
    'Stop and risk rules derived from his own loss history, checked before every entry',
    'A fixed weekly review routine that replaced mood-based decisions with data-based adjustments',
  ],
}

const REVIEWS: { text: string; name: string; meta: string }[] = [
  {
    text:
      'The auto-journal finally gave me clean data about my own trading. I found patterns — like my losing streak after lunch — that I would never have spotted in a spreadsheet.',
    name: 'M. R.',
    meta: 'Pro plan, 4 months',
  },
  {
    text:
      'Challenge mode is the closest thing to the real evaluation I have tried. I built my risk routine there before applying to a prop firm, and the dashboard habits carried over directly.',
    name: 'S. K.',
    meta: 'Elite plan, 6 months',
  },
  {
    text:
      'Replay, journal, and statistics in one tool. No more exporting data and copying numbers by hand — that alone paid for the subscription.',
    name: 'T. B.',
    meta: 'Elite plan, 3 months',
  },
]

export default function LandingPage() {
  const { session, loading } = useAuthStore()
  const { settings } = useSiteSettings()
  const location = useLocation()

  usePageMeta({
    title: 'FRBacktest — Trading Replay Platform',
    description:
      'Trading-Replay, automatisches Trade-Journal, Prop-Firm-Challenge-Modus und Edge-Analytics — trainiere deine Strategie an historischen Daten, ohne Risiko.',
    path: location.pathname,
  })

  if (loading) return <AuthLoading />
  // Signed-in visitors land on the dashboard — unless they explicitly open
  // /landing (keeps the marketing page reachable while staying logged in).
  if (session && location.pathname !== '/landing') {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <div className="landing" id="main-content" tabIndex={-1}>
      <header className="lp-nav-wrap">
        <nav className="lp-nav">
          <span className="lp-logo">FRBacktest</span>
          <div className="lp-nav-links">
            <a href="#features">Features</a>
            <a href="#case-studies">Case Studies</a>
            <a href="#reviews">Reviews</a>
            <a href="#pricing">Pricing</a>
            <a href="#faq">FAQ</a>
            <Link to="/contact">Contact</Link>
          </div>
          <div className="lp-nav-cta">
            <Link className="lp-btn ghost" to="/login">Sign in</Link>
            <Link className="lp-btn solid" to="/signup">Try free</Link>
          </div>
        </nav>
      </header>

      <section className="lp-hero">
        <div className="lp-glow" aria-hidden="true" />
        <h1 className="lp-headline">
          {settings.heroTitle.split('\n').map((line, i) => (
            <span key={i}>
              {line}
              {i < settings.heroTitle.split('\n').length - 1 && <br />}
            </span>
          ))}
        </h1>
        <p className="lp-sub">{settings.heroSubtitle}</p>
        <div className="lp-hero-cta">
          <Link className="lp-btn solid lg" to="/signup">Start backtesting free</Link>
          <a className="lp-btn ghost lg" href="#features">
            See what's inside
            <Icon name="chevronRight" size={14} />
          </a>
        </div>
        <p className="lp-micro">{settings.heroMicro}</p>

        <div className="lp-shot">
          <ChartMock />
        </div>
      </section>

      <section className="lp-strip">
        {['Replay engine', 'Auto journal', 'Prop-firm mode', 'Signal scanner', 'Portfolio backtests', 'Edge analytics'].map((s) => (
          <span key={s} className="lp-chip">{s}</span>
        ))}
      </section>

      <section className="lp-section" id="features">
        <div className="lp-section-head">
          <span className="lp-eyebrow">Features</span>
          <h2>{settings.featuresTitle}</h2>
          <p>
            Built around the loop that actually makes traders better: take the
            trade, log what happened, look at the pattern, change one thing.
          </p>
        </div>

        <div className="lp-features">
          {FEATURES.map((f) => (
            <article key={f.title} className="lp-feature">
              <span className="lp-feature-icon">
                <Icon name={f.icon} size={17} />
              </span>
              <h3>{f.title}</h3>
              <p>{f.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="lp-section" id="case-studies">
        <div className="lp-section-head">
          <span className="lp-eyebrow">Case Study</span>
          <h2>What a real shift looks like</h2>
          <p>
            A typical journey with FRBacktest — from uncontrolled demo trading
            to data-driven decisions.
          </p>
        </div>

        <article className="lp-case">
          <div className="lp-case-head">
            <h3>{CASE_STUDY.headline}</h3>
            <p className="lp-case-person">{CASE_STUDY.person}</p>
          </div>
          <div className="lp-case-body">
            <div className="lp-case-col">
              <h4>The starting point</h4>
              <p>{CASE_STUDY.problem}</p>
              <h4>The approach</h4>
              <p>{CASE_STUDY.approach}</p>
            </div>
            <div className="lp-case-col">
              <h4>Result after 90 days</h4>
              <ul className="lp-case-results">
                {CASE_STUDY.result.map((r) => (
                  <li key={r}>
                    <Icon name="check" size={13} />
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </article>
      </section>

      <section className="lp-section" id="reviews">
        <div className="lp-section-head">
          <span className="lp-eyebrow">Reviews</span>
          <h2>What traders say about FRBacktest</h2>
          <p>Feedback from users working with replay, journal, and analytics.</p>
        </div>

        <div className="lp-reviews">
          {REVIEWS.map((r) => (
            <article key={r.name} className="lp-review">
              <div className="lp-review-stars" aria-label="5 von 5 Sternen">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Icon key={i} name="star" size={13} filled />
                ))}
              </div>
              <p className="lp-review-text">„{r.text}“</p>
              <p className="lp-review-name">
                <strong>{r.name}</strong> · {r.meta}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="lp-section" id="pricing">
        <div className="lp-section-head">
          <span className="lp-eyebrow">Pricing</span>
          <h2>{settings.pricingTitle}</h2>
          <p>{settings.pricingSubtitle}</p>
        </div>

        <div className="lp-plans">
          {PLAN_ORDER.map((id) => {
            const plan = PLANS[id]
            const featured = id === 'pro'
            return (
              <div key={id} className={`lp-plan ${featured ? 'featured' : ''}`}>
                {featured && <span className="lp-plan-tag">Most popular</span>}
                <div className="lp-plan-name">{plan.name}</div>
                <div className="lp-plan-price">{plan.price}</div>
                <p className="lp-plan-blurb">{plan.blurb}</p>
                <ul className="lp-plan-list">
                  {plan.highlights.map((h) => (
                    <li key={h}>
                      <Icon name="check" size={13} />
                      {h}
                    </li>
                  ))}
                </ul>
                <Link
                  className={`lp-btn ${featured ? 'solid' : 'ghost'} full`}
                  to="/signup"
                >
                  {id === 'free' ? 'Get started' : `Choose ${plan.name}`}
                </Link>
              </div>
            )
          })}
        </div>
        <p className="lp-micro">{settings.pricingNote}</p>
      </section>

      <section className="lp-section lp-section-tight" id="faq">
        <div className="lp-section-head">
          <span className="lp-eyebrow">FAQ</span>
          <h2>Frequently asked questions</h2>
          <p>Answers to the questions we get most often.</p>
        </div>

        <div className="lp-faq">
          {FAQS.map((f) => (
            <details key={f.q} className="lp-faq-item">
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
        <p className="lp-faq-more">
          Still have a question? <Link to="/contact">Write to us</Link> — we usually
          reply within 24 hours.
        </p>
      </section>

      <section className="lp-cta">
        <h2>{settings.ctaTitle}</h2>
        <p>{settings.ctaSubtitle}</p>
        <Link className="lp-btn solid lg" to="/signup">Create a free account</Link>
      </section>

      <footer className="lp-footer">
        <span className="lp-logo">FRBacktest</span>
        <div className="lp-footer-links">
          <a href="#features">Features</a>
          <a href="#case-studies">Case Studies</a>
          <a href="#reviews">Reviews</a>
          <a href="#pricing">Pricing</a>
          <a href="#faq">FAQ</a>
          <Link to="/contact">Contact</Link>
          <Link to="/login">Sign in</Link>
        </div>
        <div className="lp-footer-legal">
          <Link to="/impressum">Impressum</Link>
          <Link to="/datenschutz">Datenschutz</Link>
          <Link to="/agb">AGB</Link>
          <Link to="/cookies">Cookies</Link>
          <Link to="/widerruf">Widerruf</Link>
          <Link to="/barrierefreiheit">Barrierefreiheit</Link>
        </div>
        <span className="lp-footer-note">{settings.footerNote}</span>
        <p className="lp-legal-note">{settings.disclaimer}</p>
      </footer>

      <div className="lp-sticky-cta">
        <span>Start free — no risk, no account needed</span>
        <Link className="lp-btn solid" to="/signup">Try now</Link>
      </div>
    </div>
  )
}
