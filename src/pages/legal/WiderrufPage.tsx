import LegalLayout from './LegalLayout'
import { appName, appUrl, contactEmail, operatorName, operatorAddress, updatedAt } from './legalInfo'

export default function WiderrufPage() {
  return (
    <LegalLayout title="Right of Withdrawal & Cancellation">
      <section className="legal-section">
        <h2>1. Right of withdrawal for consumers</h2>
        <p>
          Consumers have a statutory right to withdraw from a paid contract within{' '}
          <strong>14 days</strong>.
        </p>
        <p>
          The period begins upon receipt of this notice, but at the latest when the contract is
          concluded. Sending the withdrawal in good time is sufficient to meet the deadline.
        </p>
      </section>

      <section className="legal-section">
        <h2>2. Note on immediate provision of digital content</h2>
        <p>
          If you begin using a digital service immediately after the contract is concluded, the right
          of withdrawal expires once the service has been fully provided, provided you have expressly
          agreed that we may begin performance before the withdrawal period expires and have
          confirmed your knowledge of the loss of the right of withdrawal. {appName} is currently
          offered free of charge, so no withdrawal is necessary.
        </p>
      </section>

      <section className="legal-section">
        <h2>3. Consequences of withdrawal</h2>
        <p>
          In the event of a valid withdrawal, you will receive any payments made back without undue
          delay and at the latest within 14 days of receipt of the withdrawal. For subscription
          contracts, the service ends with the withdrawal; amounts already paid but not used are
          refunded on a pro rata basis.
        </p>
      </section>

      <section className="legal-section">
        <h2>4. How to declare a withdrawal</h2>
        <p>
          Send your withdrawal to:
          <br />
          {operatorName}
          <br />
          {operatorAddress}
          <br />
          Email: {contactEmail}
          <br />
          ({appUrl})
        </p>
        <p>
          Sending the withdrawal in good time before the deadline expires is sufficient. You may use
          the following template:
        </p>
        <blockquote className="legal-quote">
          &ldquo;I/we hereby withdraw from the contract concluded by me/us for the provision of the
          following digital service: {appName} (backtesting application) — concluded on [date], with
          the email address [email address] …&rdquo;
        </blockquote>
      </section>

      <section className="legal-section">
        <h2>5. Subscription cancellation</h2>
        <p>
          Paid subscriptions can be cancelled at the end of the respective term, unless statutory
          cancellation rights apply earlier. Cancellation can be made informally by email to{' '}
          {contactEmail} or from the Account page. An account can be fully deleted at any time from
          the Account page.
        </p>
      </section>

      <p className="legal-warn">
        Note: this document does not replace legal advice. Fill in operator details in{' '}
        <code>src/pages/legal/legalInfo.ts</code> before going live. Last updated: {updatedAt}.
      </p>
    </LegalLayout>
  )
}
