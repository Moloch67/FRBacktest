import { appName, appUrl, contactEmail, operatorName, operatorAddress } from '../pages/legal/legalInfo'

/** Injects structured data (JSON-LD) from the shared legal constants. */
export function initStructuredData() {
  const localBusiness = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: appName,
    url: appUrl,
    email: contactEmail,
    address: {
      '@type': 'PostalAddress',
      streetAddress: operatorAddress,
      addressLocality: '',
      postalCode: '',
      addressCountry: 'DE',
    },
    founder: { '@type': 'Person', name: operatorName },
    description:
      'Trading replay platform: bar-by-bar replay, auto-journal, prop-firm challenge mode, and edge analytics.',
  }

  const script = document.createElement('script')
  script.type = 'application/ld+json'
  script.id = 'frb-structured-data'
  script.textContent = JSON.stringify(localBusiness)
  document.head.appendChild(script)
}
