# Public website analytics

The website uses the shared Agentix PostHog US project for anonymous page views
and page leaves. It starts only after the visitor chooses **Allow analytics** and
stops when they choose **Don’t allow**. No replay, account identity, free-text
inputs, query strings or URL fragments are sent. This is not part of the app or
CLI. Other hosts and preview builds do not start analytics.

## Deploy and check

Set the existing browser project token as the production-only Vercel build
variable `POSTHOG_PROJECT_TOKEN`; never use a personal API key. The Vercel build
serves `dist/`. Without the token, the site still builds and works normally.

From this website folder run `npm ci && npm test && npm run build`. To check a
production build, open the canonical host in a fresh browser context, verify no
PostHog request until opt-in, then verify one `$pageview` with the correct
`agentix_project_id` and `environment: production`. For an end-to-end test, add
`?agentix_qa=1` on the page being checked; the event gets an `agentix_qa` flag so
it can be excluded from production reporting.
