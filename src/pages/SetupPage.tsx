/** Shown when the Supabase env vars are missing, so the app fails legibly. */
export default function SetupPage() {
  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: 520 }}>
        <div className="auth-logo">FRBacktest</div>
        <h1 className="auth-title">Backend not configured</h1>
        <p className="auth-note">
          Create a <code>.env.local</code> in the project root with your Supabase
          project's URL and anon key, then restart <code>npm run dev</code>.
        </p>
        <pre className="setup-pre">
{`VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...`}
        </pre>
        <p className="auth-note">
          Both values are in the Supabase dashboard under Project Settings → API.
          See <code>SETUP.md</code> for the full walkthrough.
        </p>
      </div>
    </div>
  )
}
