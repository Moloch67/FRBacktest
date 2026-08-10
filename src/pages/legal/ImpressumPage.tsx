import LegalLayout from './LegalLayout'
import { appName, contactEmail, operatorName, operatorAddress, updatedAt } from './legalInfo'

export default function ImpressumPage() {
  return (
    <LegalLayout title="Impressum">
      <section className="legal-section">
        <h2>Angaben gemäß § 5 DDG</h2>
        <p>
          {appName}
          <br />
          {operatorName}
          <br />
          {operatorAddress}
        </p>
      </section>

      <section className="legal-section">
        <h2>Kontakt</h2>
        <p>
          E-Mail: {contactEmail}
          <br />
          Telefon: [Telefonnummer, optional]
        </p>
      </section>

      <section className="legal-section">
        <h2>Umsatzsteuer-Identifikationsnummer</h2>
        <p>Umsatzsteuer-Identifikationsnummer gemäß § 27a UStG: [USt-IdNr. eintragen]</p>
      </section>

      <section className="legal-section">
        <h2>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h2>
        <p>
          {operatorName}
          <br />
          {operatorAddress}
        </p>
      </section>

      <section className="legal-section">
        <h2>Haftung für Inhalte</h2>
        <p>
          Als Diensteanbieter sind wir für eigene Inhalte auf diesen Seiten nach den allgemeinen
          Gesetzen verantwortlich. Wir sind jedoch nicht verpflichtet, übermittelte oder
          gespeicherte fremde Informationen zu überwachen oder nach Umständen zu forschen, die auf
          eine rechtswidrige Tätigkeit hinweisen. Die Nutzung von {appName} unterliegt den{' '}
          <a href="/agb">Allgemeinen Geschäftsbedingungen</a>.
        </p>
      </section>

      <section className="legal-section">
        <h2>Hinweis auf externe Links</h2>
        <p>
          Diese Website enthält gegebenenfalls Links zu externen Websites Dritter, auf deren Inhalte
          wir keinen Einfluss haben. Für die Inhalte der verlinkten Seiten ist stets der jeweilige
          Anbieter oder Betreiber der Seiten verantwortlich.
        </p>
      </section>

      <p className="legal-warn">
        Vor dem Livegang auszufüllen: Betreibername, Adresse, Kontakt-E-Mail und ggf. USt-IdNr. in{' '}
        <code>src/pages/legal/legalInfo.ts</code> sowie die Platzhalter in diesem Text ersetzen.
        Stand: {updatedAt}.
      </p>
    </LegalLayout>
  )
}
