# localstripe-admin

A lightweight admin UI for [localstripe](https://github.com/adrienverge/localstripe) — browse, inspect, and manage resources in your local mock Stripe instance.

localstripe is a fake but stateful Stripe server for testing. It's useful, but it has no dashboard — you can only interact with it via curl or a Stripe SDK. This project gives it a visual frontend so you can see what's in there without memorising Stripe API paths.

## Running the project

There are three ways to run this, depending on your setup.

### Docker Compose (standalone)

This is the simplest option if you just want both containers running together without any other orchestration. Create a `docker-compose.yml` at the repo root or alongside it:

```yaml
services:
  localstripe:
    image: adrienverge/localstripe:latest
    ports:
      - "8420:8420"

  admin:
    build: .
    ports:
      - "8080:8080"
    environment:
      - LOCALSTRIPE_URL=http://localstripe:8420
    depends_on:
      - localstripe
```

```bash
docker compose up --build
```

Then open `http://localhost:8080`. The admin UI proxies all API calls through to the localstripe container — you don't need to touch port 8420 directly.

### .NET Aspire

If you're already using Aspire for local orchestration, you can wire both containers into your `AppHost`:

```csharp
var localstripe = builder.AddContainer("localstripe", "adrienverge/localstripe", "latest")
    .WithEndpoint(port: 8420, targetPort: 8420, name: "api");

var admin = builder.AddDockerfile("stripe-admin", "../path/to/localstripe-admin")
    .WithEndpoint(port: 8080, targetPort: 8080, name: "ui")
    .WithEnvironment("LOCALSTRIPE_URL", localstripe.GetEndpoint("api"));
```

`AddDockerfile` builds the Docker image from the local Dockerfile — no registry needed. Aspire runs `docker build` at startup, tags the image locally, and manages the container lifecycle. This is the preferred approach when localstripe-admin is part of a larger development environment, because you get the Aspire dashboard's telemetry, logs, and service dependency graph for free.

Note: `AddDockerfile` requires .NET Aspire 9.0+. On earlier versions, you'd need to build the image manually (`docker build -t localstripe-admin .`) and then reference it with `AddContainer`.

### Local development (no Docker)

If you want to iterate on the UI itself, run it with Vite's dev server. You'll need localstripe running separately on `localhost:8420` — either via Docker (`docker run -p 8420:8420 adrienverge/localstripe:latest`) or installed directly via pip.

```bash
npm install
npm run dev
```

This opens the dev server at `http://localhost:5173`. Vite's built-in proxy (configured in `vite.config.ts`) forwards `/stripe/*` requests to `localhost:8420`, so the same proxy pattern works in dev as in production — no code changes needed between environments.

**First-run note:** The Dockerfile expects `package-lock.json` to exist (it uses `npm ci` for deterministic installs). After cloning, run `npm install` once to generate it. Alternatively, if you don't care about lockfile determinism during early development, change the Dockerfile's `RUN npm ci` to `RUN npm install`.

## Building the Docker image

```bash
docker build -t localstripe-admin .
```

This is a multi-stage build. The first stage uses `node:22-alpine` to run `npm ci` and `vite build`, producing the static assets. The second stage copies those assets into `nginx:alpine` along with the nginx config template. The final image is small — it's just nginx serving static files with a reverse proxy rule.

No Docker registry is involved at any point. The image exists only in your local Docker daemon, which is all you need for local development tooling.

## Architecture and design decisions

### Why a separate repository (not a fork of localstripe)

localstripe is a Python (aiohttp) server that mimics the Stripe API. This project is a Vue application that consumes that API. There's no shared code, and forking would mean carrying a Python codebase, its git history, and its GPL-3.0 license obligations for no benefit.

GPL-3.0 is the important factor here. localstripe is GPL-3.0 licensed. If the admin UI were added to that repository, there would be a strong argument that it becomes a derivative work and must also be GPL-3.0. Keeping them as separate programs that communicate over HTTP makes the licensing boundary unambiguous — they're independent works that happen to talk to each other over a network socket.

### Why Vue SPA rather than .NET Razor Pages

The admin UI is fundamentally a CRUD browser over a REST API — list resources, inspect JSON, delete test data. That's almost entirely client-side work. A .NET backend would sit between the browser and localstripe doing nothing except proxying requests, adding a runtime dependency (the ASP.NET Core runtime in the Docker image) and build complexity for zero value.

nginx handles the proxying in a few lines of config. The Docker image contains only nginx and static files, keeping it fast to build and tiny to run.

### The `/stripe/` proxy path

This is the core architectural trick. Both in development and production, the Vue app makes all API requests to `/stripe/v1/...` on its own origin. The request never leaves the current host — it gets rewritten and forwarded to localstripe server-side:

- **In development:** Vite's dev server proxy (configured in `vite.config.ts`) intercepts `/stripe/*` and forwards to `http://localhost:8420` with the prefix stripped.
- **In production:** The nginx config does the same thing via `proxy_pass`.

This avoids CORS entirely. The browser only ever talks to one origin, regardless of whether localstripe is on the same host, in another container, or behind a service mesh. The `LOCALSTRIPE_URL` environment variable controls where nginx proxies to, and it's resolved at container startup via nginx's built-in `envsubst` templating — no custom entrypoint script needed.

### The resource registry (`src/resources.ts`)

Every resource type the UI knows about is defined in a single file as a flat record. Each entry specifies the Stripe API endpoint, a display label, an icon, and which fields to show as columns in the list table:

```ts
customers: {
  label: "Customers",
  endpoint: "customers",
  icon: "👤",
  listColumns: [
    { key: "id", label: "ID" },
    { key: "email", label: "Email" },
    { key: "description", label: "Description" },
    { key: "created", label: "Created" },
  ],
},
```

The sidebar, router, list view, and detail view all derive from this registry. There are no resource-specific components or routes. Adding support for a new endpoint that localstripe starts supporting is a single object added to this file — no new Vue components, no new routes, no new composables.

This design was chosen specifically to address the sync concern: localstripe will add endpoints over time, and the cost of keeping up should be as close to zero as possible.

### No Stripe SDK

The API client (`src/composables/useStripe.ts`) is a thin wrapper around `fetch` that adds the auth header and the `/stripe/v1` base path. There's no Stripe Node SDK or generated client.

This is intentional. The Stripe SDK is designed for talking to real Stripe, with retry logic, idempotency key management, webhook signature verification, and API version negotiation — none of which applies to a mock server. A raw HTTP client is simpler, has zero dependencies, and makes it obvious what's happening at the network level, which matters when the whole point of this tool is to inspect and debug API state.

### The API key

The default key is `sk_test_12345`, hardcoded in `useStripe.ts`. localstripe accepts any key that starts with `sk_test_` — it doesn't validate them. If you need a different key for some reason, change the constant in that file. There's no need for a settings UI or environment variable for this since localstripe doesn't care what the key is.

## What the UI does

- **Dashboard:** Shows a card per resource type with a count of how many objects exist. Cards that return a 404 (meaning localstripe doesn't support that endpoint) are shown as "not supported" rather than erroring out.
- **List view:** A table of all objects for a given resource type, with clickable IDs that navigate to the detail view. Includes a delete button per row.
- **Detail view:** A recursive JSON tree rendering of the full Stripe object. Useful for inspecting nested structures like subscription items, invoice line items, or payment method details.
- **Flush all data:** A button in the sidebar footer that calls `DELETE /_config/data` on localstripe, wiping everything. Confirms before executing.

## Adding new resource types

Edit `src/resources.ts` and add an entry:

```ts
tax_rates: {
  label: "Tax Rates",
  endpoint: "tax_rates",
  icon: "🏛️",
  listColumns: [
    { key: "id", label: "ID" },
    { key: "display_name", label: "Name" },
    { key: "percentage", label: "%" },
    { key: "active", label: "Active" },
  ],
},
```

The sidebar, list table, and detail view pick it up automatically. If localstripe doesn't actually support the endpoint yet, the list view will show the error message from the API rather than crashing.

## Limitations and potential improvements

- **No create/edit forms.** The UI is read-only plus delete. Creating test data is still done via curl, a Stripe SDK, or your application under test. Adding creation forms would be useful but is a significant amount of work — each resource type has different required fields, and localstripe's subset of supported fields doesn't always match Stripe's docs.
- **No pagination.** The list view fetches the default page from the API. localstripe returns all objects anyway for most resource types (it's a test server with small datasets), but if you end up with hundreds of objects, a "load more" button using Stripe's cursor pagination (`starting_after`) would help.
- **No webhook management UI.** localstripe has a `/_config/webhooks` endpoint for registering webhook URLs. A UI for managing these would be a natural addition.
- **No real-time updates.** If your application creates objects in localstripe while the admin UI is open, you need to click Refresh. Polling or a WebSocket bridge would fix this, but it's probably not worth the complexity for a dev tool.
- **The resource registry is static.** In theory, you could auto-discover which endpoints localstripe supports by probing them at startup. In practice, the registry approach is simpler, more predictable, and makes the column configuration explicit.
