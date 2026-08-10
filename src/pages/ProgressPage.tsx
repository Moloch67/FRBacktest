import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useGamificationStore, useStreak } from '../store/gamificationStore'
import { levelFromXp, currentStreak } from '../utils/gamification'
import BadgeGrid from '../components/Progress/BadgeGrid'
import ActivityHeatmap from '../components/Progress/ActivityHeatmap'
import OnboardingChecklist from '../components/Progress/OnboardingChecklist'
import Icon from '../components/ui/Icon'

/**
 * The "progress" side of the product: level, streak, badges, and the personal
 * engagement stats the roadmap's analytics section calls out (active days,
 * sessions run, trades taken) -- for your own practice, not for a dashboard
 * that never gets looked at.
 */
export default function ProgressPage() {
  const s = useGamificationStore()
  const streak = useStreak()
  const level = useMemo(() => levelFromXp(s.xp), [s.xp])

  const winRate = s.tradesClosed > 0 ? (s.wins / s.tradesClosed) * 100 : 0

  return (
    <div className="journal-page">
      <header className="journal-head">
        <div>
          <h1>Progress</h1>
          <p>
            Level {level.level} · {s.badges.length} badges ·{' '}
            {currentStreak(s.activeDays) > 0 ? `${streak}-day streak` : 'streak broken — start a session'}
          </p>
        </div>
      </header>

      <section className="panel">
        <div className="panel-head">
          <span className="panel-head-title">
            <Icon name="trophy" size={13} />
            Level {level.level}
          </span>
          <span className="panel-head-meta mono">
            {level.into.toFixed(0)} / {level.needed.toFixed(0)} XP
          </span>
        </div>
        <div className="xp-track">
          <div
            className="xp-fill"
            style={{ width: `${(level.progress * 100).toFixed(1)}%` }}
          />
        </div>
        <p className="mc-note">
          XP comes from good practice — replays, trades with a stop, journal
          notes, saved sessions, challenges. The next level unlocks no features;
          it's just a marker that the reps are adding up.
        </p>
      </section>

      <div className="dash-grid">
        <section className="panel">
          <div className="panel-head">
            <span className="panel-head-title">
              <Icon name="flame" size={13} />
              Habit
            </span>
            <span className="panel-head-meta">last 16 weeks</span>
          </div>
          <ActivityHeatmap />
          <p className="mc-note">
            Longest run: <strong>{s.bestStreakDays} days</strong> in a row. The
            streak only counts days with actual work, so a quick peek at the
            dashboard doesn't inflate it.
          </p>
        </section>

        <section className="panel">
          <div className="panel-head">
            <span className="panel-head-title">
              <Icon name="stats" size={13} />
              Practice totals
            </span>
            <Link className="panel-head-link" to="/statistics">Statistics</Link>
          </div>
          <div className="progress-stats">
            <ProgStat label="Replays run" value={String(s.replays)} />
            <ProgStat label="Trades taken" value={String(s.tradesPlaced)} />
            <ProgStat label="Win rate" value={`${winRate.toFixed(0)}%`} />
            <ProgStat label="Best win streak" value={`${s.bestWinStreak}`} />
            <ProgStat label="Journal notes" value={String(s.journalTags)} />
            <ProgStat label="Sessions saved" value={String(s.sessionsSaved)} />
            <ProgStat label="Challenges" value={String(s.challengesStarted)} />
            <ProgStat label="Scans / backtests" value={`${s.scannerRuns} / ${s.portfolioRuns}`} />
          </div>
          <p className="mc-note">
            No session-length clock on purpose — a short, honest session beats
            an hour of fidgeting. The counts above are the engagement metrics
            that matter for practice.
          </p>
        </section>
      </div>

      <OnboardingChecklist />

      <BadgeGrid />
    </div>
  )
}

function ProgStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="prog-stat">
      <div className="prog-stat-label">{label}</div>
      <div className="prog-stat-value mono">{value}</div>
    </div>
  )
}
