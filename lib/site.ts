// Lornet Games is served as a subpage of the existing Lornet domain for now.
export const SITE_ORIGIN = 'https://www.lornet.xyz'
export const BASE_PATH = '/games'
export const SITE_URL = `${SITE_ORIGIN}${BASE_PATH}`

export function withBasePath(path: string) {
  return `${BASE_PATH}${path.startsWith('/') ? path : `/${path}`}`
}
