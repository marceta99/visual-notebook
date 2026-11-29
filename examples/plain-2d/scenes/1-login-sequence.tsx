import { Mermaid } from '../../../../mermaid'
import type { SceneProps, Step } from '../../../../kit'

export const title = 'Login with token refresh'
export const diagram = true

// [from, to, label, step title, step text]
const msgs: [string, string, string, string, string][] = [
  ['B', 'A', 'POST /login (email, password)', 'Login.', 'The browser sends credentials over TLS. This is the only time the password travels.'],
  ['A', 'B', '200 access token (15 min) + refresh token', 'Tokens issued.', 'The API verifies the password hash and returns a short-lived access token and a long-lived refresh token. Short life limits damage if the access token leaks.'],
  ['B', 'A', 'GET /orders (Bearer access token)', 'Authenticated call.', 'Every request carries the access token. The API checks its signature and expiry without a database lookup.'],
  ['A', 'B', '401 token expired', 'Token expires.', 'After 15 minutes the expiry check fails, so the API answers 401 instead of data.'],
  ['B', 'A', 'POST /refresh (refresh token)', 'Refresh.', 'The browser silently trades the refresh token for a new access token, so the user is not asked to log in again.'],
  ['A', 'B', '200 new access token + rotated refresh token', 'Rotation.', 'The API returns a new access token and a new refresh token, and invalidates the old one. Reusing an old refresh token then signals theft.'],
  ['B', 'A', 'GET /orders (Bearer new token)', 'Retry succeeds.', 'The original request is retried with the new token and now returns 200 with the orders.'],
]

export const steps: Step[] = msgs.map(([, , , t, text]) => ({ title: t, text }))

export default function Scene({ step }: SceneProps) {
  const body = msgs
    .slice(0, step + 1)
    .map(([f, t, l], i) => {
      const line = `    ${f}->>${t}: ${l}`
      return i === step ? `    rect rgba(255, 209, 102, 0.28)\n  ${line}\n    end` : line
    })
    .join('\n')
  const code = `sequenceDiagram\n    participant B as Browser\n    participant A as API\n${body}`
  return <Mermaid code={code} />
}
