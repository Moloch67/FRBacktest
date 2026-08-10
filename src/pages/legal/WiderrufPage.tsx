import LegalLayout from './LegalLayout'
import { appName, appUrl, contactEmail, operatorName, operatorAddress, updatedAt } from './legalInfo'

export default function WiderrufPage() {
  return (
    <LegalLayout title="Widerrufs- & Stornierungsbelehrung">
      <section className="legal-section">
        <h2>1. Widerrufsrecht für Verbraucher</h2>
        <p>
          Verbraucher im Sinne des § 13 BGB haben bei Abschluss eines entgeltlichen Vertrags ein
          gesetzliches Widerrufsrecht von <strong>14 Tagen</strong> (§§ 355, 356 BGB).
        </p>
        <p>
          Die Frist beginnt nach Erhalt dieser Belehrung, spätestens jedoch bei Vertragsschluss.
          Zur Wahrung der Frist genügt die rechtzeitige Absendung des Widerrufs.
        </p>
      </section>

      <section className="legal-section">
        <h2>2. Hinweis bei sofortiger Bereitstellung digitaler Inhalte</h2>
        <p>
          Wenn Sie die Nutzung eines digitalen Angebots unmittelbar nach Vertragsschluss beginnen,
          erlischt das Widerrufsrecht mit der vollständigen Erbringung der Leistung, sofern Sie
          ausdrücklich zugestimmt haben, dass wir vor Ablauf der Widerrufsfrist mit der Ausführung
          beginnen, und die Kenntnis vom Erlöschen des Widerrufsrechts bestätigt haben (§ 356 Abs. 5
          BGB). {appName} wird aktuell kostenlos angeboten; ein Widerruf ist daher nicht erforderlich.
        </p>
      </section>

      <section className="legal-section">
        <h2>3. Widerrufsfolgen</h2>
        <p>
          Im Fall eines wirksamen Widerrufs erhalten Sie geleistete Zahlungen unverzüglich und
          spätestens binnen 14 Tagen ab Eingang des Widerrufs zurück. Bei Abonnementverträgen endet
          die Leistung mit dem Widerruf; bereits gezahlte, aber nicht genutzte Anteile werden
          anteilig erstattet.
        </p>
      </section>

      <section className="legal-section">
        <h2>4. So erklären Sie den Widerruf</h2>
        <p>
          Richten Sie den Widerruf an:
          <br />
          {operatorName}
          <br />
          {operatorAddress}
          <br />
          E-Mail: {contactEmail}
          <br />
          ({appUrl})
        </p>
        <p>
          Zur Wahrung der Frist genügt die rechtzeitige Absendung des Widerrufs vor Ablauf der
          Frist. Sie können dafür das folgende Muster verwenden:
        </p>
        <blockquote className="legal-quote">
          „Hiermit widerrufe(n) ich/wir den von mir/uns abgeschlossenen Vertrag über die Erbringung
          der folgenden digitalen Dienstleistung: {appName} (Backtesting-Anwendung) — abgeschlossen
          am [Datum], mit der E-Mail-Adresse [E-Mail-Adresse] …“
        </blockquote>
      </section>

      <section className="legal-section">
        <h2>5. Abo-Kündigung</h2>
        <p>
          Kostenpflichtige Abonnements sind zum Ende der jeweiligen Laufzeit kündbar, sofern
          gesetzliche Kündigungsrechte (z.&nbsp;B. bei Unmöglichkeit oder unzumutbarer
          Fortsetzung) nicht früher greifen. Die Kündigung kann formlos per E-Mail an {contactEmail}{' '}
          oder über die Konto-Seite erfolgen. Ein Konto kann jederzeit über die Konto-Seite
          vollständig gelöscht werden.
        </p>
      </section>

      <p className="legal-warn">
        Hinweis: Dieses Dokument ersetzt keine Rechtsberatung. Betreiberangaben in{' '}
        <code>src/pages/legal/legalInfo.ts</code> vor Livegang ausfüllen. Stand: {updatedAt}.
      </p>
    </LegalLayout>
  )
}
