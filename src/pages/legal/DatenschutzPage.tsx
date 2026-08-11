import LegalLayout from './LegalLayout'
import { appName, appUrl, contactEmail, operatorName, operatorAddress, updatedAt } from './legalInfo'

export default function DatenschutzPage() {
  return (
    <LegalLayout title="Privacy Policy">
      <section className="legal-section">
        <h2>1. Controller</h2>
        <p>
          Controller within the meaning of the General Data Protection Regulation (GDPR):
          <br />
          {operatorName}
          <br />
          {operatorAddress}
          <br />
          Email: {contactEmail}
        </p>
      </section>

      <section className="legal-section">
        <h2>2. Overview</h2>
        <p>
          {appName} is a backtesting and simulation environment for personal use. The application is
          delivered through a browser ({appUrl}). We only process personal data insofar as it is
          necessary to provide the features. No advertising profiles are built and no cross-visit
          tracking takes place.
        </p>
      </section>

      <section className="legal-section">
        <h2>3. Data processed and purposes</h2>
        <ul>
          <li>
            <strong>Account data</strong> (email address, display name): providing the account,
            sign-in, and communication (e.g. password resets). Legal basis: Art. 6(1)(b) GDPR
            (contract).
          </li>
          <li>
            <strong>Content data</strong> (journal entries, saved replays/sessions, challenge data):
            core features of the application, stored with Supabase. Legal basis: Art. 6(1)(b) GDPR.
          </li>
          <li>
            <strong>Local browser data</strong> (progress, notifications, most recently selected
            scanner symbols, consent status): stored solely in the device&rsquo;s{' '}
            <code>localStorage</code>, see the <a href="/cookies">Cookie Policy</a>. It is not
            transmitted to us.
          </li>
          <li>
            <strong>Payment data</strong>: no payments are processed at this time. Should paid plans
            be introduced, this will be handled exclusively through a certified payment provider
            (e.g. Stripe); payment data is then transmitted directly to that provider and not stored
            by us.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>4. Processing on our behalf (hosting)</h2>
        <p>
          Authentication, database, and application hosting are provided by Supabase, Inc., 970 West
          Broadway, Suite 500, Jackson, WY 83001, USA. A data processing agreement (Art. 28 GDPR) is
          in place with Supabase. Supabase is certified under the EU-US Data Privacy Framework; data
          transfers to the USA take place on this basis (adequacy decision of the EU Commission).
          Server locations may be outside the EU.
        </p>
      </section>

      <section className="legal-section">
        <h2>5. Retention period</h2>
        <p>
          Account and content data are stored until the account is deleted. Deletion can be
          triggered at any time from the Account page (&ldquo;Delete account&rdquo;); all associated
          data, including authentication, is then irreversibly removed. Supabase backups are retained
          for a maximum of 30 days. You can delete local browser data at any time through your
          browser settings.
        </p>
      </section>

      <section className="legal-section">
        <h2>6. Disclosure to third parties</h2>
        <p>
          Data is only shared with the processor named in section 4 and with authorities where we
          are legally obliged to do so. No data is sold and none is transmitted to advertising
          providers.
        </p>
      </section>

      <section className="legal-section">
        <h2>7. Your rights</h2>
        <p>You have the following rights:</p>
        <ul>
          <li>access to the data processed (Art. 15 GDPR),</li>
          <li>rectification of inaccurate data (Art. 16 GDPR),</li>
          <li>erasure (Art. 17 GDPR) — also available at any time from the Account page,</li>
          <li>restriction of processing (Art. 18 GDPR),</li>
          <li>data portability (Art. 20 GDPR) — an export is available on the Account page,</li>
          <li>objection (Art. 21 GDPR),</li>
          <li>withdrawal of consent given (Art. 7(3) GDPR),</li>
          <li>
            to lodge a complaint with a supervisory authority, in particular the data protection
            authority responsible for your place of residence (Art. 77 GDPR).
          </li>
        </ul>
        <p>Please direct requests to: {contactEmail}</p>
      </section>

      <section className="legal-section">
        <h2>8. Security</h2>
        <p>
          Passwords are stored by Supabase Auth exclusively as a hash and are never transmitted or
          stored in plain text. All communication is encrypted (TLS/HTTPS). Access to your data is
          restricted by sign-in.
        </p>
      </section>

      <section className="legal-section">
        <h2>9. Automated decision-making</h2>
        <p>
          No automated decision-making, including profiling within the meaning of Art. 22 GDPR,
          takes place.
        </p>
      </section>

      <p className="legal-warn">
        Complete before going live: replace the operator details and contact email in{' '}
        <code>src/pages/legal/legalInfo.ts</code> and have this reviewed by a data protection expert
        for your target jurisdiction. Last updated: {updatedAt}.
      </p>
    </LegalLayout>
  )
}
