# LaunchPerks integrations

Browsing and browser-local saves need no credentials. Copy `.env.example` to
`.env.local` for development or set the same names in your host's secret manager.
Restart after changing values. Do not prefix them with `NEXT_PUBLIC_`, commit
them, or include cookies, authorization headers, OAuth callback query strings,
request bodies or provider errors in logs.

## App and owner

- Set `APP_URL` to the exact browser origin (HTTPS, or HTTP on loopback for
  development), without a path. It determines redirects, secure cookie flags
  and the required `Origin` on JSON mutations. Forward the original `Origin`
  through your proxy. Never derive it from forwarded host headers.
- Generate `SESSION_SECRET` and `OWNER_PASSWORD` independently with
  `openssl rand -hex 32` twice. They require at least 32 and 16 characters
  respectively. Use a password manager. `/admin` sign-in uses only the owner
  password, never a social identity. Enforce a login rate limit at your edge
  too: the built-in limit (eight failed attempts per minute) is per process.
- `CONTACT_EMAIL` is an **optional public business email for the contact
  `mailto:` link only**. Do not use a private address. It is not a login,
  notification service or recovery channel.
- `POST /api/admin/login` with `{"password":"..."}` issues a signed, HTTP-only,
  SameSite Strict owner cookie for one hour. `POST /api/admin/logout` with `{}`
  clears it. Use `await isOwner()` from `@/lib/server/owner` in server pages.
  Rotating the password invalidates owner sessions. Rotating `SESSION_SECRET`
  invalidates all cookies (including active X sign-ins).
- Owner-only `GET /api/admin/settings` reports field names and fixed masks, not
  values. `POST` to that route with `{"id":"app"}`, `"x"`, `"mongodb"` or
  `"stripe"` runs the selected check. A configured status is not proof of
  connectivity. This API never writes environment variables or tests live keys.

## Optional extra API inventory

Leave `EXTRA_API_KEY` and `EXTRA_API_SECRET` empty unless tracking a credential
pair. The owner-only `extra` entry shows fixed masks and is configured only
when both fields are set. LaunchPerks never sends them to a provider or runs a
connection test. To rotate, issue a replacement pair with the provider, update
both server secrets, restart and revoke the previous pair.

## Optional X account

Configure a confidential Web App in X developer settings, with OAuth 2.0 read
permissions, `X_CLIENT_ID`, `X_CLIENT_SECRET` and the exact callback
`<APP_URL>/api/auth/x/callback`. Start at `GET /api/auth/x?next=/saved`. The
authorization check in settings tests reachability only; sign in to exercise
the secret and callback. Verify `GET /api/session`, then sign out with
`POST /api/auth/logout` and `{}`. Rotate the secret in X and replace it on the
server before repeating the check.

The flow uses a ten-minute signed state/PKCE cookie, S256 and `tweet.read
users.read` for `/2/users/me`. No follow, post, offline access or other write
scope is requested. Tokens are discarded after profile lookup. The seven-day
signed HTTP-only account cookie contains the X ID, display name and username;
signed cookies are not encrypted. Logout clears cookies in this browser.

Before testing OAuth, exclude `/api/auth/x/callback` (including its query) from
development request logs using Next's `logging.incomingRequests.ignore`, or
disable incoming request logging. Configure proxy and hosting logs separately
to omit query strings. A redirect cannot remove an already logged URL.

## MongoDB

Set `MONGODB_URI` and optionally `MONGODB_DB` (default `launchperks`, overriding
any path in the URI). Grant the app user `readWrite` on that database only, use
TLS for remote databases, and restrict network access to the server. Settings
pings the database; also exercise a save to check permissions. Rotate by making
a second user, switching the URI, verifying read/write and revoking the old user.

`GET /api/saved` and `PUT /api/saved` with `{"id":"claude","saved":true}`
return `{ids}` for the signed-in account only. Send `false` to remove. MongoDB
stores a set of catalog IDs in `saved` keyed by X ID, separate from local saves.
`testPremium` contains one test entitlement per X ID, including Stripe session
and event IDs and grant time. No card details or OAuth tokens are stored.

## Stripe — test mode only

1. Configure X and MongoDB first. In Stripe test mode create a product and an
   active fixed **one-time** price with your chosen positive amount and currency.
   Set `STRIPE_TEST_PRICE_ID` and `STRIPE_TEST_SECRET_KEY` (`sk_test_...`).
   Checkout uses that price directly. There is no default amount.
2. Configure a test snapshot event endpoint at
   `<APP_URL>/api/webhooks/stripe` for `checkout.session.completed` and
   `checkout.session.async_payment_succeeded`. Set `STRIPE_TEST_WEBHOOK_SECRET`
   to that endpoint's signing secret. For local testing use
   `stripe listen --forward-to localhost:3000/api/webhooks/stripe` and the
   signing secret from that listener instead. Do not mix endpoint secrets.
3. Run the Stripe settings check to verify the key and price. Sign in, use
   `POST /api/checkout` with `{}`, open the returned URL and use a Stripe test
   payment method. The `/premium?checkout=success` redirect does not grant
   access. Wait for the verified event before refreshing `GET /api/session`
   and `GET /api/premium`. Cancellation returns to `/premium?checkout=cancel`.
4. The webhook verifies the raw signed body and timestamp, checks the paid
   test session, product, account reference and Stripe line item. Retrying an
   event cannot create another entitlement. Database or provider errors return
   a retryable error. Resend the same event in Stripe to check idempotency.
   Generic sample events without the application metadata do not grant access.
5. Roll test keys and webhook secrets in Stripe, replace them on the server,
   restart, test a delivery and then revoke the old credentials. Finish pending
   sessions before changing prices; only the currently configured price qualifies.

Leave `STRIPE_LIVE_*` empty. These optional staging fields are checked for
presence only. No live client, live credential test, billing toggle or fallback
exists. If staged credentials need rotation, replace them in Stripe and your
secret manager. A live key supplied as a test key disables checkout.

All browser mutations require `Content-Type: application/json` and the same
origin. The Stripe endpoint instead requires `Stripe-Signature` on its raw
payload. Run isolated server checks with `node --import tsx --test tests/server*.test.ts`.
