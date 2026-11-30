# AdventureHub Storefront (UI)

A multi-tenant, white-label booking storefront. Each tenant gets the same UX, styled and configured to its brand through config only. It runs entirely on **mock data** for now.

Project docs live in `../docs/`. Start with `../docs/PROJECT_STATUS.md` and `../CLAUDE.md`.

## Run

```bash
npm install
npm run dev        # http://localhost:3000 → redirects to /booknordics/products
```

Try the same page under each tenant:

| Tenant | URL | What it shows |
|---|---|---|
| BookNordics (our own) | `/booknordics/products` | AH default "common" theme |
| FarOut (external, has a website) | `/farout/products` | Teal, Open Sans, square outline buttons, "Back to FarOut" link |
| Wildtrail (`demo-alt`, no website) | `/demo-alt/products` | Serif headings, warm palette, pill buttons, no ratings, fewer sorts |

A **Demo tenant** switcher sits bottom-left, and a **Customise** button bottom-right opens a temporary theme studio: change colours, fonts, shapes and card style live, check contrast, then copy the result as tenant config. Hide both with `NEXT_PUBLIC_DEMO_TOOLS=false`.

### Useful env flags (`.env.local`)

| Variable | Effect |
|---|---|
| `MOCK_LATENCY_MS=1500` | Slower mock API, to see loading states |
| `MOCK_FAIL=search` | Search throws, to see the error state |
| `NEXT_PUBLIC_DEMO_TOOLS=false` | Hides the demo tools (tenant switcher, theme studio, sample pages) |

## Listing URLs (public contract)

`/[tenant]/products?q=kayak&category=wildlife,boat&duration=upTo2h,2to4h&sort=price-asc&page=2` (`page` = how many batches of results are loaded; the listing uses infinite scroll)

Unknown or invalid params are ignored. Defaults are left out of the URL.

## Add a tenant

1. Copy `src/tenants/demo-alt.ts` to `src/tenants/<slug>.ts` and override only what differs from the defaults (`src/theme/theme.ts`).
2. Register it in `src/tenants/index.ts`.
3. Add its mock products to `src/data/mock/catalog.ts`.

No component changes should be needed. If one is, add a generic config field instead.

## The five seams (where real systems plug in)

| # | Seam | File |
|---|---|---|
| 1 | Tenant config source | `src/tenants/index.ts` → `getTenantConfig()` |
| 2 | Tenant resolution | `src/app/[tenant]/layout.tsx` (path today; domain later) |
| 3 | Data services | `src/data/services.ts`: `productService` and `availabilityService` (mock today; AH API adapter later). The booking widget reaches them through server actions in `src/app/actions/` |
| 4 | Theme injection | `src/components/TenantTheme.tsx` |
| 5 | Booking & payment | not built yet |

See `../docs/HANDOFF.md` and `../docs/KNOWN_GAPS.md`.

## Checks

```bash
npx tsc --noEmit && npx eslint src && npx next build
```
