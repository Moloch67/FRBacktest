import LegalLayout from './LegalLayout'
import { appName, appUrl, contactEmail, operatorName, operatorAddress, updatedAt } from './legalInfo'

export default function DatenschutzPage() {
  return (
    <LegalLayout title="Datenschutzerklärung">
      <section className="legal-section">
        <h2>1. Verantwortlicher</h2>
        <p>
          Verantwortlicher im Sinne der Datenschutz-Grundverordnung (DSGVO):
          <br />
          {operatorName}
          <br />
          {operatorAddress}
          <br />
          E-Mail: {contactEmail}
        </p>
      </section>

      <section className="legal-section">
        <h2>2. Überblick</h2>
        <p>
          {appName} ist eine Backtesting-Simulationsumgebung für den Eigenbetrieb. Die Anwendung
          wird über einen Browser ({appUrl}) bereitgestellt. Wir verarbeiten personenbezogene Daten
          nur, soweit dies für die Bereitstellung der Funktionen erforderlich ist. Es findet keine
          werbliche Profilbildung und kein Tracking über Seitenbesuche statt.
        </p>
      </section>

      <section className="legal-section">
        <h2>3. Verarbeitete Daten und Zwecke</h2>
        <ul>
          <li>
            <strong>Kontodaten</strong> (E-Mail-Adresse, Anzeigename): Bereitstellung des Kontos,
            Anmeldung und Kommunikation (z.&nbsp;B. Passwort-Zurücksetzung). Rechtsgrundlage:
            Art. 6 Abs. 1 lit. b DSGVO (Vertrag).
          </li>
          <li>
            <strong>Inhaltsdaten</strong> (Journaleinträge, gespeicherte Replays/Sessions,
            Challenge-Daten): Kernfunktionen der Anwendung, Speicherung bei Supabase.
            Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.
          </li>
          <li>
            <strong>Lokale Daten im Browser</strong> (Spielstand, Benachrichtigungen, zuletzt
            gewählte Scanner-Symbols, Einwilligungsstatus): ausschließlich im{' '}
            <code>localStorage</code> des Endgeräts, siehe{' '}
            <a href="/cookies">Cookie-Richtlinie</a>. Sie werden nicht an uns übertragen.
          </li>
          <li>
            <strong>Zahlungsdaten</strong>: Aktuell werden keine Zahlungen verarbeitet. Sollten
            kostenpflichtige Pläne eingeführt werden, erfolgt dies ausschließlich über einen
            zertifizierten Zahlungsdienstleister (z.&nbsp;B. Stripe); Zahlungsdaten werden dann
            direkt an diesen übertragen und nicht von uns gespeichert.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>4. Auftragsverarbeitung (Hosting)</h2>
        <p>
          Authentifizierung, Datenbank und Hosting der Anwendung erfolgen über Supabase, Inc., 970
          West Broadway, Suite 500, Jackson, WY 83001, USA. Mit Supabase besteht ein Vertrag über
          Auftragsverarbeitung (Art. 28 DSGVO). Supabase ist nach dem EU-US Data Privacy Framework
          zertifiziert; Datenübermittlungen in die USA erfolgen auf dieser Grundlage (Angemessenheitsbeschluss
          der EU-Kommission). Serverstandorte können außerhalb der EU liegen.
        </p>
      </section>

      <section className="legal-section">
        <h2>5. Speicherdauer</h2>
        <p>
          Kontodaten und Inhaltsdaten werden gespeichert, bis das Konto gelöscht wird. Eine Löschung
          kann jederzeit über die Konto-Seite („Konto löschen“) selbst ausgelöst werden; dabei werden
          alle zugehörigen Daten einschließlich der Authentifizierung unwiderruflich entfernt.
          Sicherheitskopien von Supabase werden für maximal 30 Tage aufbewahrt. Lokale Browser-Daten
          können Sie jederzeit über die Browser-Einstellungen löschen.
        </p>
      </section>

      <section className="legal-section">
        <h2>6. Weitergabe an Dritte</h2>
        <p>
          Eine Weitergabe erfolgt nur an den in Abschnitt 4 genannten Auftragsverarbeiter und an
          Behörden, soweit wir gesetzlich dazu verpflichtet sind. Es findet kein Verkauf von Daten
          und keine Übermittlung an Werbedienstleister statt.
        </p>
      </section>

      <section className="legal-section">
        <h2>7. Ihre Rechte</h2>
        <p>Sie haben gegenüber uns folgende Rechte:</p>
        <ul>
          <li>Auskunft über verarbeitete Daten (Art. 15 DSGVO),</li>
          <li>Berichtigung unrichtiger Daten (Art. 16 DSGVO),</li>
          <li>Löschung (Art. 17 DSGVO) — jederzeit auch direkt über die Konto-Seite,</li>
          <li>Einschränkung der Verarbeitung (Art. 18 DSGVO),</li>
          <li>Datenübertragbarkeit (Art. 20 DSGVO) — ein Export ist auf der Konto-Seite verfügbar,</li>
          <li>Widerspruch (Art. 21 DSGVO),</li>
          <li>Widerruf erteilter Einwilligungen (Art. 7 Abs. 3 DSGVO),</li>
          <li>
            Beschwerde bei einer Aufsichtsbehörde, insbesondere der für unseren Sitz zuständigen
            Datenschutz-Aufsichtsbehörde (Art. 77 DSGVO).
          </li>
        </ul>
        <p>Richten Sie Anfragen bitte an: {contactEmail}</p>
      </section>

      <section className="legal-section">
        <h2>8. Sicherheit</h2>
        <p>
          Passwörter werden von Supabase Auth ausschließlich als Hash gespeichert und nie im
          Klartext übertragen oder abgelegt. Die gesamte Kommunikation erfolgt verschlüsselt
          (TLS/HTTPS). Zugriffe auf Ihre Daten sind über die Anmeldung beschränkt.
        </p>
      </section>

      <section className="legal-section">
        <h2>9. Automatisierte Entscheidungsfindung</h2>
        <p>
          Eine automatisierte Entscheidungsfindung einschließlich Profiling im Sinne des
          Art. 22 DSGVO findet nicht statt.
        </p>
      </section>

      <p className="legal-warn">
        Vor dem Livegang auszufüllen: Betreiberangaben und Kontakt-E-Mail in{' '}
        <code>src/pages/legal/legalInfo.ts</code> ersetzen und ggf. durch einen Datenschutzexperten
        prüfen lassen. Stand: {updatedAt}.
      </p>
    </LegalLayout>
  )
}
