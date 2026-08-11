import LegalLayout from './LegalLayout'
import { appName, contactEmail, operatorName, operatorAddress, updatedAt } from './legalInfo'

export default function ImpressumPage() {
  return (
    <LegalLayout title="Legal Notice">
      <section className="legal-section">
        <h2>Operator</h2>
        <p>
          {appName}
          <br />
          {operatorName}
          <br />
          {operatorAddress}
        </p>
      </section>

      <section className="legal-section">
        <h2>Contact</h2>
        <p>
          Email: {contactEmail}
          <br />
          Phone: [phone number, optional]
        </p>
      </section>

      <section className="legal-section">
        <h2>VAT identification number</h2>
        <p>VAT identification number: [enter VAT ID]</p>
      </section>

      <section className="legal-section">
        <h2>Responsible for content</h2>
        <p>
          {operatorName}
          <br />
          {operatorAddress}
        </p>
      </section>

      <section className="legal-section">
        <h2>Liability for content</h2>
        <p>
          As a service provider, we are responsible for our own content on these pages under general
          law. We are, however, not obliged to monitor transmitted or stored third-party information
          or to investigate circumstances that indicate unlawful activity. Use of {appName} is
          subject to the <a href="/terms">Terms of Service</a>.
        </p>
      </section>

      <section className="legal-section">
        <h2>External links</h2>
        <p>
          This website may contain links to external third-party websites over whose content we have
          no control. The respective provider or operator of the linked pages is always responsible
          for their content.
        </p>
      </section>

      <p className="legal-warn">
        Complete before going live: operator name, address, contact email, and VAT ID (if
        applicable) in <code>src/pages/legal/legalInfo.ts</code>, plus the placeholders in this text.
        Have these documents reviewed by a lawyer for your target jurisdiction. Last updated:{' '}
        {updatedAt}.
      </p>
    </LegalLayout>
  )
}
