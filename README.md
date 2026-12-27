# LaunchPerks by Flowtrackai OS

A founder directory built with Next.js App Router. **Local owner review only.** No deployment or live billing is configured. The required Next.js and `eslint-config-next` versions are pinned to 15.5.7. npm flags security issues with this Next.js release; upgrade to a supported patched version and retest before public use.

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

Copy `.env.example` to `.env.local`, set the exact `APP_URL`, a private random `SESSION_SECRET` and a separate `OWNER_PASSWORD`, and restart. Use the [owner wizard](http://localhost:3000/admin) to review masked configuration, run read-only checks, and follow rotation instructions. Make credential changes in the server environment, **not** in the browser. No owner access is available by default.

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
