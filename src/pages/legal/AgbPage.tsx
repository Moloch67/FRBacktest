import LegalLayout from './LegalLayout'
import { appName, appUrl, contactEmail, updatedAt } from './legalInfo'

export default function AgbPage() {
  return (
    <LegalLayout title="Allgemeine Geschäftsbedingungen (AGB)">
      <section className="legal-section">
        <h2>1. Geltungsbereich</h2>
        <p>
          Diese Allgemeinen Geschäftsbedingungen gelten für die Nutzung der Webanwendung {appName}{' '}
          ({appUrl}) durch Verbraucher und Unternehmer. Mit der Registrierung oder Nutzung der
          Anwendung akzeptieren Sie diese Bedingungen.
        </p>
      </section>

      <section className="legal-section">
        <h2>2. Leistungsbeschreibung</h2>
        <p>
          {appName} stellt eine browserbasierte Backtesting-Simulationsumgebung bereit: historische
          Kursdaten können abgespielt, Trades simuliert und Journale geführt werden. Die Anwendung
          wird derzeit kostenlos angeboten. Kostenpflichtige Pläne können künftig eingeführt werden;
          die Bedingungen hierzu werden vor Einführung ergänzt.
        </p>
      </section>

      <section className="legal-section">
        <h2>3. Registrierung und Konto</h2>
        <ul>
          <li>Sie müssen ein Konto mit einer gültigen E-Mail-Adresse erstellen.</li>
          <li>Sie sind verpflichtet, Zugangsdaten vertraulich zu behandeln und uns über Missbrauch zu informieren.</li>
          <li>Ein Konto ist nicht übertragbar. Mehrfachkonten desselben Anbieters sind nicht zulässig.</li>
          <li>Sie können Ihr Konto jederzeit über die Konto-Seite löschen; damit werden alle zugehörigen Daten entfernt.</li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>4. Keine Anlageberatung, keine Anlagevermittlung</h2>
        <p>
          {appName} ist ein Werkzeug zur Simulation. Wir erbringen keine Anlageberatung,
          Anlagevermittlung, keine Vermittlung von Finanzinstrumenten und keine individuelle
          Empfehlung. Inhalte der Anwendung sind keine Aufforderung zum Erwerb oder Verkauf von
          Finanzinstrumenten. Handel mit Forex, CFDs und anderen gehebelten Produkten kann zum
          vollständigen Verlust des eingesetzten Kapitals führen.
        </p>
      </section>

      <section className="legal-section">
        <h2>5. Haftungsausschluss für Backtesting-Ergebnisse</h2>
        <p>
          Backtesting-Ergebnisse sind hypothetisch. Sie beruhen auf historischen Daten und
          Simulationen, berücksichtigen gegebenenfalls keine Liquidität, Slippage, Orderausführung,
          Gebühren oder reale Marktbedingungen und sind keine Garantie oder Indikation für
          zukünftige Ergebnisse. Für Handelsentscheidungen, die Sie auf Basis der Anwendung treffen,
          übernehmen wir keine Haftung.
        </p>
      </section>

      <section className="legal-section">
        <h2>6. Pflichten der Nutzer</h2>
        <ul>
          <li>Sie stellen sicher, dass Ihre Inhalte (Journale, Challenges, Kommentare) keine Rechte Dritter verletzen.</li>
          <li>Missbrauch, Umgehung von Zugriffsbeschränkungen, automatisierter Massenzugriff und Beeinträchtigung des Betriebs sind untersagt.</li>
          <li>Bei Verstoß können wir Inhalte entfernen und das Konto vorübergehend sperren oder löschen.</li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>7. Geistiges Eigentum</h2>
        <p>
          Die Anwendung, ihre Oberfläche und die enthaltene Software sind urheberrechtlich
          geschützt. Eine Vervielfältigung, Verbreitung oder Verwertung über den vertragsgemäßen
          Gebrauch hinaus ist nicht gestattet.
        </p>
      </section>

      <section className="legal-section">
        <h2>8. Haftung</h2>
        <p>
          Wir haften unbeschränkt für Vorsatz und grobe Fahrlässigkeit sowie nach den gesetzlichen
          Vorgaben für Verletzungen von Leben, Körper und Gesundheit und nach dem
          Produkthaftungsgesetz. Im Übrigen ist unsere Haftung auf den vertragstypischen,
          vorhersehbaren Schaden begrenzt, soweit es um leichte Fahrlässigkeit geht. Die Haftung
          nach § 44a TKG (früher § 7 ff. TMG) bleibt unberührt: Wir sind für eigene Inhalte
          verantwortlich, aber nicht verpflichtet, fremde Inhalte dauerhaft zu überwachen.
        </p>
      </section>

      <section className="legal-section">
        <h2>9. Verfügbarkeit und Änderungen</h2>
        <p>
          Die Anwendung wird ohne Gewähr auf ständige Verfügbarkeit bereitgestellt
          („as is“). Wir dürfen Funktionen ändern, einstellen oder die Anwendung einstellen, soweit
          dies für Sie zumutbar ist. Wesentliche Änderungen dieser AGB teilen wir Ihnen per E-Mail
          mit; sie gelten als angenommen, wenn Sie der Änderung nicht innerhalb von sechs Wochen
          widersprechen.
        </p>
      </section>

      <section className="legal-section">
        <h2>10. Streitbeilegung und Schlussbestimmungen</h2>
        <p>
          Es gilt das Recht der Bundesrepublik Deutschland unter Ausschluss des UN-Kaufrechts,
          soweit zwingende Verbraucherschutzbestimmungen nicht etwas anderes vorschreiben. Für
          Verbraucher gilt die Gerichtsbarkeit ihres Wohnsitzes. Wir sind nicht bereit und nicht
          verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle
          teilzunehmen (Hinweis nach § 36 VSBG; EU-Plattform zur Online-Streitbeilegung:{' '}
          <a href="https://ec.europa.eu/consumers/odr" rel="noreferrer" target="_blank">
            ec.europa.eu/consumers/odr
          </a>
          ). Sollten einzelne Bestimmungen unwirksam sein, bleibt die Wirksamkeit der übrigen
          Bestimmungen unberührt.
        </p>
      </section>

      <p className="legal-warn">
        Vor Veröffentlichung rechtlich prüfen lassen. Stand: {updatedAt}. Kontakt: {contactEmail}
      </p>
    </LegalLayout>
  )
}
