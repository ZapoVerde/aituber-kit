import {
  isOpenCodeInferenceUrl,
  withOpenCodeSessionHeader,
} from '../../../features/chat/opencodeAuth'

const STORAGE_KEY = 'opencode-session-id'
const GO_URL = 'https://opencode.ai/inference/go/openai/v1'
const CONSOLE_URL = 'https://opencode.ai/inference/openai/v1'

describe('opencodeAuth', () => {
  const originalSessionEnv = process.env.NEXT_PUBLIC_OPENCODE_SESSION_ID

  beforeEach(() => {
    window.localStorage.clear()
    delete process.env.NEXT_PUBLIC_OPENCODE_SESSION_ID
  })

  afterAll(() => {
    if (originalSessionEnv === undefined) {
      delete process.env.NEXT_PUBLIC_OPENCODE_SESSION_ID
    } else {
      process.env.NEXT_PUBLIC_OPENCODE_SESSION_ID = originalSessionEnv
    }
  })

  describe('isOpenCodeInferenceUrl', () => {
    it('accepts both OpenCode inference gateways', () => {
      expect(isOpenCodeInferenceUrl(GO_URL)).toBe(true)
      expect(isOpenCodeInferenceUrl(CONSOLE_URL)).toBe(true)
    })

    it('rejects other hosts and non-inference OpenCode paths', () => {
      expect(isOpenCodeInferenceUrl('https://opencode.ai/zen/go/v1')).toBe(
        false
      )
      expect(
        isOpenCodeInferenceUrl('https://example.com/inference/go/openai/v1')
      ).toBe(false)
      expect(isOpenCodeInferenceUrl('not a url')).toBe(false)
    })
  })

  describe('withOpenCodeSessionHeader', () => {
    it('injects one stable session id per install', () => {
      const first = JSON.parse(withOpenCodeSessionHeader('{}', GO_URL))
      const second = JSON.parse(withOpenCodeSessionHeader('{}', GO_URL))

      expect(first['x-opencode-session']).toBeTruthy()
      expect(second['x-opencode-session']).toBe(first['x-opencode-session'])
      expect(window.localStorage.getItem(STORAGE_KEY)).toBe(
        first['x-opencode-session']
      )
    })

    it('keeps a caller-supplied session header', () => {
      const headers = JSON.stringify({ 'X-OpenCode-Session': 'ses_explicit' })
      expect(withOpenCodeSessionHeader(headers, GO_URL)).toBe(headers)
    })

    it('leaves non-OpenCode URLs untouched', () => {
      expect(withOpenCodeSessionHeader('{}', 'https://api.openai.com/v1')).toBe(
        '{}'
      )
    })

    it('leaves malformed JSON for the existing validator to report', () => {
      expect(withOpenCodeSessionHeader('{oops', GO_URL)).toBe('{oops')
    })

    it('prefers a configured session id over storage', () => {
      process.env.NEXT_PUBLIC_OPENCODE_SESSION_ID = 'ses_configured'
      const headers = JSON.parse(withOpenCodeSessionHeader('{}', CONSOLE_URL))
      expect(headers['x-opencode-session']).toBe('ses_configured')
    })
  })
})
