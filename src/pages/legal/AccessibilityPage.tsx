import LegalLayout from './LegalLayout'
import { appName, contactEmail, updatedAt } from './legalInfo'
import usePageMeta from '../../hooks/usePageMeta'

export default function AccessibilityPage() {
  usePageMeta({
    title: 'Erklärung zur Barrierefreiheit — FRBacktest',
    description: `Erklärung zur Barrierefreiheit der Website ${appName} gemäß Barrierefreiheitsstärkungsgesetz (BFSG).`,
    path: '/barrierefreiheit',
  })

  return (
    <LegalLayout title="Erklärung zur Barrierefreiheit">
      <section className="legal-section">
        <h2>1. Zielsetzung</h2>
        <p>
          {appName} möchte seine Website so barrierefrei wie möglich gestalten. Die
          gesetzlichen Grundlagen bilden das Barrierefreiheitsstärkungsgesetz (BFSG) und die
          Barrierefreiheitsanforderungen (BFSGV) sowie für den öffentlichen Sektor die BITV 2.0.
          Diese Erklärung gilt für die Website <a href="https://frbacktest.vercel.app">frbacktest.vercel.app</a>.
        </p>
      </section>

      <section className="legal-section">
        <h2>2. Stand der Vereinbarkeit</h2>
        <p>
          Diese Website ist <strong>teilweise</strong> mit den Anforderungen der WCAG 2.1 (Konformitätsstufe AA)
          vereinbar. Die noch bestehenden Einschränkungen arbeiten wir kontinuierlich ab.
        </p>
      </section>

      <section className="legal-section">
        <h2>3. Bereits umgesetzte Maßnahmen</h2>
        <ul className="legal-list">
          <li>Vollständige Bedienbarkeit per Tastatur inkl. sichtbarer Fokus-Indikatoren</li>
          <li>Semantisches HTML (Navigationen, Überschriftenhierarchie, Formular-Labels)</li>
          <li>Brotkrumen-Navigation und „Zum Inhalt springen"-Link</li>
          <li>Screenreader-taugliche Beschriftungen (aria-labels, aria-live bei Formularfehlern)</li>
          <li>Ausreichende Kontrastverhältnisse und skalierbare Schriftgrößen</li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>4. Nicht barrierefreie Inhalte</h2>
        <p>
          Einzelne interaktive Komponenten im angemeldeten Bereich (z. B. Chart-Interaktionen)
          sind für assistive Technologien noch nicht vollständig zugänglich. Diese werden im
          Rahmen der laufenden Entwicklung nachgerüstet.
        </p>
      </section>

      <section className="legal-section">
        <h2>5. Feedback und Kontakt</h2>
        <p>
          Sind Ihnen Mängel beim barrierefreien Zugang aufgefallen? Melden Sie uns diese gerne:
        </p>
        <p>
          E-Mail: <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
          <br />
          Bitte beschreiben Sie das Problem und nennen Sie die betroffene Unterseite.
        </p>
      </section>

      <section className="legal-section">
        <h2>6. Durchsetzungsverfahren</h2>
        <p>
          Wenn Ihre Anfrage innerhalb von sechs Wochen nicht zufriedenstellend beantwortet wird,
          können Sie sich an die zuständige Durchsetzungsstelle wenden. Informationen und die
          Kontaktdaten der zuständigen Stelle (Schlichtungsstelle gemäß § 17 BFSG bzw.
          Landesbeauftragte für Barrierefreiheit) finden Sie unter:
          <br />
          <a href="https://www.bundesfachstelle-barrierefreiheit.de" target="_blank" rel="noopener noreferrer">
            www.bundesfachstelle-barrierefreiheit.de
          </a>
        </p>
      </section>

      <p className="legal-warn">
        Diese Erklärung wurde zuletzt am {updatedAt} überarbeitet.
      </p>
    </LegalLayout>
  )
}
