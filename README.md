# LaunchPerks by Flowtrackai OS

A founder directory built with Next.js App Router. **Local owner review only.** No deployment or live billing is configured.

## Run locally

Use Node 22.24.0 or newer and npm. The MongoDB 8 driver requires this minimum even when the directory runs without a database connection. From the repository root:

```sh
npm ci
npm run dev
```

Open [LaunchPerks](http://localhost:3000). No environment file, social login or external service is required for the public directory.

- Search by name, use case or provider, filter by category and sort by name or maximum credits. A listing opens the provider's pricing, limits, eligibility and official links.
- Select up to three perks for comparison. Guest bookmarks and selections stay in local browser storage. X account saves use a separate MongoDB list. A shared link includes only public offer IDs, never a reference to an account. Anyone with that link can see the snapshot.
- The calculator caps savings at the lower of available credit and eligible spend over the selected months. Only enter eligible costs, after applying provider-specific percentages, caps and exclusions. An advertised maximum is not an award.
- About, Our work and Contact are linked in the shared footer and mobile menu. Contact creates a mail draft if `CONTACT_EMAIL` is set. Otherwise it can copy a draft; it never claims to submit a message.

## Owner setup

Copy `.env.example` to `.env.local`, set the exact `APP_URL`, a private random `SESSION_SECRET` and a separate `OWNER_PASSWORD`, and restart. Use /admin to review masked configuration and run connection checks. To enable credential entry, set LAUNCHPERKS_VAULT_KEY to a separate random 64-character hexadecimal value and LAUNCHPERKS_VAULT_DIR to an absolute private persistent directory outside the web root. Back up the key separately. This encrypted file store is intended for one persistent server. For ephemeral or multi-instance deployments use environment secrets instead. X, Stripe test and extra API fields can be replaced or removed in the owner wizard. Server defaults apply when a saved override is removed. Keep database and bootstrap secrets in the environment.

See [integration setup and rotation](docs/integrations.md) for X OAuth, MongoDB, optional credentials, test Checkout and webhook delivery. Premium lists require an authenticated account and a signed, verified Stripe test purchase. No amount is hardcoded. Live keys are presence-only inventory; leave them blank. Use only a test Stripe account and test payment methods.

## Verify

```sh
npm test
npm run lint
npm run typecheck
npm run build
```

Run `npm run build` outside a running dev server's checkout; both write to `.next`. Use `npm start` for local build verification. Unit and route tests use isolated provider fixtures, not external accounts. For a connected check, follow the manual verification steps in the integration guide.

## Sources and assets

- [Catalog and review notes](docs/sources.md) link to the provider terms. Edit `lib/offers.ts` to update the catalog and keep IDs stable for existing links.
- `public/images` contains the supplied opening, work and office photographs. No company logo or live brand reference was provided; the name is typeset.
- `public/providers` contains [SVG Logos](https://github.com/gilbarbara/logos) via Iconify (CC0 collection). Marks identify the listed products; they belong to their respective owners and do not imply endorsement. The UI uses Lucide icons and locally served Manrope, Newsreader and DM Sans fonts.

## Local Stripe Checkout

For a local-only installation, install Stripe CLI, configure the private vault, and save the sandbox secret key in /admin. Run `npm run stripe:local` while testing. Set STRIPE_CLI_PATH to the executable if it is outside PATH. The command uses the configured one-time test price or creates a £5 sandbox price if missing, saves the CLI signing secret encrypted, and forwards completed checkouts to this app only. Restart it when resuming tests. Keep staging webhook credentials separate.
