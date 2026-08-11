import LegalLayout from './LegalLayout'
import { appName, contactEmail, updatedAt } from './legalInfo'
import usePageMeta from '../../hooks/usePageMeta'

export default function AccessibilityPage() {
  usePageMeta({
    title: 'Accessibility Statement — FRBacktest',
    description: `Accessibility statement for the ${appName} website.`,
    path: '/accessibility',
  })

  return (
    <LegalLayout title="Accessibility Statement">
      <section className="legal-section">
        <h2>1. Our commitment</h2>
        <p>
          {appName} aims to make its website as accessible as possible, following the Web Content
          Accessibility Guidelines (WCAG) 2.1 at conformance level AA. This statement applies to the
          website <a href="https://frbacktest.vercel.app">frbacktest.vercel.app</a>.
        </p>
      </section>

      <section className="legal-section">
        <h2>2. Conformance status</h2>
        <p>
          This website is <strong>partially</strong> conformant with the requirements of WCAG 2.1
          (level AA). We are continuously working through the remaining limitations.
        </p>
      </section>

      <section className="legal-section">
        <h2>3. Measures already in place</h2>
        <ul className="legal-list">
          <li>Full keyboard operability, including visible focus indicators</li>
          <li>Semantic HTML (navigation, heading hierarchy, form labels)</li>
          <li>Breadcrumb navigation and a &ldquo;skip to content&rdquo; link</li>
          <li>Screen-reader-friendly labelling (aria-labels, aria-live for form errors)</li>
          <li>Sufficient contrast ratios and scalable font sizes</li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>4. Non-accessible content</h2>
        <p>
          Some interactive components in the signed-in area (e.g. chart interactions) are not yet
          fully accessible to assistive technologies. These will be improved as part of ongoing
          development.
        </p>
      </section>

      <section className="legal-section">
        <h2>5. Feedback and contact</h2>
        <p>Have you noticed any barriers to accessible access? We would be glad to hear from you:</p>
        <p>
          Email: <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
          <br />
          Please describe the problem and name the affected page.
        </p>
      </section>

      <p className="legal-warn">This statement was last revised on {updatedAt}.</p>
    </LegalLayout>
  )
}
