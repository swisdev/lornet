export const ADMIN_EMAIL = 'lolfaw99@gmail.com'

export type UserRole = 'admin' | 'user'

export function normalizeEmail(email?: string | null) {
  return (email ?? '').trim().toLowerCase()
}

export function isAdminEmail(email?: string | null) {
  return normalizeEmail(email) === ADMIN_EMAIL
}

export function getRole(email?: string | null): UserRole {
  return isAdminEmail(email) ? 'admin' : 'user'
}

export function getDisplayName(email?: string | null, metadataName?: string | null) {
  if (metadataName?.trim()) return metadataName.trim()
  const localPart = (email ?? '').split('@')[0] ?? ''
  return localPart || 'Player'
}

export function getInitials(email?: string | null, metadataName?: string | null) {
  const source = getDisplayName(email, metadataName)
  const parts = source.split(/[\s._-]+/).filter(Boolean)
  const letters = parts.length > 1 ? `${parts[0][0]}${parts[1][0]}` : source.slice(0, 2)
  return letters.toUpperCase()
}
