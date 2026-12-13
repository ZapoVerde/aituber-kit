/**
 * OpenCode (Go / Console) needs a stable `x-opencode-session` header on every
 * inference request; the gateway uses it for routing and prompt caching and
 * rejects requests without it.
 *
 * This mirrors the Dibbler orchestrator's rule: generate one id per install,
 * persist it, and inject it for any OpenCode inference base URL so the user
 * does not have to configure it. A configured
 * NEXT_PUBLIC_OPENCODE_SESSION_ID wins, which is how a deployment pins the id
 * across browsers.
 */

const OPEN_CODE_SESSION_STORAGE_KEY = 'opencode-session-id'
const OPEN_CODE_SESSION_HEADER = 'x-opencode-session'

export const isOpenCodeInferenceUrl = (url: string): boolean => {
  try {
    const parsed = new URL(url)
    return (
      parsed.hostname === 'opencode.ai' &&
      parsed.pathname.startsWith('/inference/')
    )
  } catch {
    return false
  }
}

const generateSessionId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }

  // SECURITY: not a secret. This is only a routing/cache key, so a
  // Math.random fallback on a non-secure context is acceptable.
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const value = (Math.random() * 16) | 0
    const digit = char === 'x' ? value : (value & 0x3) | 0x8
    return digit.toString(16)
  })
}

export const getOpenCodeSessionId = (): string => {
  const configured = process.env.NEXT_PUBLIC_OPENCODE_SESSION_ID?.trim()
  if (configured) return configured

  if (typeof window === 'undefined') return ''

  try {
    const existing = window.localStorage
      .getItem(OPEN_CODE_SESSION_STORAGE_KEY)
      ?.trim()
    if (existing) return existing

    const generated = generateSessionId()
    window.localStorage.setItem(OPEN_CODE_SESSION_STORAGE_KEY, generated)
    return generated
  } catch {
    return ''
  }
}

const hasHeader = (headers: Record<string, unknown>, name: string): boolean =>
  Object.keys(headers).some((key) => key.toLowerCase() === name)

/**
 * Return the Custom API headers JSON with `x-opencode-session` added when the
 * URL points at an OpenCode inference gateway. An explicit header always wins,
 * and malformed JSON is returned untouched so the existing validation reports
 * it rather than being masked here.
 */
export const withOpenCodeSessionHeader = (
  headersJson: string,
  url: string
): string => {
  if (!isOpenCodeInferenceUrl(url)) return headersJson

  let headers: Record<string, unknown> = {}
  const trimmed = headersJson?.trim()

  if (trimmed) {
    try {
      const parsed = JSON.parse(trimmed)
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return headersJson
      }
      headers = parsed as Record<string, unknown>
    } catch {
      return headersJson
    }
  }

  if (hasHeader(headers, OPEN_CODE_SESSION_HEADER)) return headersJson

  const sessionId = getOpenCodeSessionId()
  if (!sessionId) return headersJson

  return JSON.stringify({ ...headers, [OPEN_CODE_SESSION_HEADER]: sessionId })
}
