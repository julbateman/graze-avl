import type { Page } from '@playwright/test'

/**
 * Keeps a test hermetic: Mapbox gets an empty base style (pins are DOM
 * markers, so they still render), and any other request that would leave
 * localhost is blocked and recorded so the test can assert there were none.
 */
const EMPTY_STYLE = {
  version: 8,
  name: 'e2e-empty',
  sources: {},
  layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#F5F0E8' } }],
}

export async function stubNetwork(page: Page): Promise<{ unexpected: string[] }> {
  const unexpected: string[] = []

  await page.route(/^https?:\/\/([a-z0-9-]+\.)*mapbox\.com\//, (route) => {
    const url = route.request().url()
    if (url.includes('/styles/v1/')) {
      return route.fulfill({ json: EMPTY_STYLE })
    }
    // Tiles, sprites, glyphs, telemetry: nothing to draw, nothing to report.
    return route.fulfill({ status: 204, body: '' })
  })

  // Fonts are self-hosted, so even Google Fonts counts as unexpected here.
  const allowed = (host: string) =>
    ['127.0.0.1', 'localhost'].includes(host) || host.endsWith('mapbox.com')

  await page.route(
    (url) => !allowed(url.hostname),
    (route) => {
      unexpected.push(route.request().url())
      return route.abort()
    }
  )

  return { unexpected }
}
