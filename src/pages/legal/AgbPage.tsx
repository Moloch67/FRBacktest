import LegalLayout from './LegalLayout'
import { appName, appUrl, contactEmail, updatedAt } from './legalInfo'

export default function AgbPage() {
  return (
    <LegalLayout title="Terms of Service">
      <section className="legal-section">
        <h2>1. Scope</h2>
        <p>
          These Terms of Service govern the use of the web application {appName} ({appUrl}) by
          consumers and businesses. By registering for or using the application, you accept these
          terms.
        </p>
      </section>

      <section className="legal-section">
        <h2>2. Description of service</h2>
        <p>
          {appName} provides a browser-based backtesting and simulation environment: historical
          price data can be replayed, trades simulated, and journals kept. The application is
          currently offered free of charge. Paid plans may be introduced in the future; the terms
          for these will be added before they launch.
        </p>
      </section>

      <section className="legal-section">
        <h2>3. Registration and account</h2>
        <ul>
          <li>You must create an account with a valid email address.</li>
          <li>You are required to keep your credentials confidential and to notify us of any misuse.</li>
          <li>An account is not transferable. Multiple accounts held by the same person are not permitted.</li>
          <li>You can delete your account at any time from the Account page; this removes all associated data.</li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>4. No investment advice, no brokerage</h2>
        <p>
          {appName} is a simulation tool. We do not provide investment advice, brokerage, the
          arrangement of financial instruments, or individual recommendations. Content within the
          application is not a solicitation to buy or sell financial instruments. Trading forex,
          CFDs, and other leveraged products can lead to the total loss of the capital invested.
        </p>
      </section>

      <section className="legal-section">
        <h2>5. Disclaimer for backtesting results</h2>
        <p>
          Backtesting results are hypothetical. They are based on historical data and simulations,
          may not account for liquidity, slippage, order execution, fees, or real market conditions,
          and are not a guarantee or indication of future results. We accept no liability for
          trading decisions you make on the basis of the application.
        </p>
      </section>

      <section className="legal-section">
        <h2>6. User obligations</h2>
        <ul>
          <li>You ensure that your content (journals, challenges, comments) does not infringe the rights of third parties.</li>
          <li>Misuse, circumventing access restrictions, automated bulk access, and interference with operations are prohibited.</li>
          <li>In the event of a breach, we may remove content and temporarily suspend or delete the account.</li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>7. Intellectual property</h2>
        <p>
          The application, its interface, and the software it contains are protected by copyright.
          Reproduction, distribution, or exploitation beyond contractual use is not permitted.
        </p>
      </section>

      <section className="legal-section">
        <h2>8. Liability</h2>
        <p>
          We are liable without limitation for intent and gross negligence, as well as under
          applicable law for injury to life, body, and health. Otherwise, our liability is limited
          to the foreseeable damage typical for this type of contract where only slight negligence
          is involved. We are responsible for our own content but are not obliged to permanently
          monitor third-party content.
        </p>
      </section>

      <section className="legal-section">
        <h2>9. Availability and changes</h2>
        <p>
          The application is provided without any guarantee of continuous availability
          (&ldquo;as is&rdquo;). We may change or discontinue features, or discontinue the
          application, insofar as this is reasonable for you. We will notify you of material changes
          to these terms by email; they are deemed accepted if you do not object within six weeks.
        </p>
      </section>

      <section className="legal-section">
        <h2>10. Dispute resolution and final provisions</h2>
        <p>
          These terms are governed by applicable law, subject to any mandatory consumer protection
          provisions of your country of residence. For consumers, the courts of their place of
          residence have jurisdiction. The EU online dispute resolution platform is available at{' '}
          <a href="https://ec.europa.eu/consumers/odr" rel="noreferrer" target="_blank">
            ec.europa.eu/consumers/odr
          </a>
          . Should individual provisions be invalid, the validity of the remaining provisions is
          unaffected.
        </p>
      </section>

      <p className="legal-warn">
        Have this reviewed by a lawyer for your target jurisdiction before publishing. Last updated:{' '}
        {updatedAt}. Contact: {contactEmail}
      </p>
    </LegalLayout>
  )
}
