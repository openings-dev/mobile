# State Management

> Assign each kind of state to its smallest durable owner.

## Current state

`LocaleProvider` owns the persisted locale preference and its typed messages. It
hydrates a valid manual selection from AsyncStorage and otherwise resolves the
device locale. `ThemeProvider` owns a persisted `system`, `light`, or `dark`
preference, resolves `system` against the current device appearance, and installs
the corresponding NativeWind runtime variables. `OpeningsCatalogProvider` exposes
a TanStack Query-backed catalog shared by the three tabs, including progressive
batches and refresh state.

`CandidateStateProvider` owns version-3 saved IDs, viewed IDs, and the previous
visit timestamp. It validates AsyncStorage content before hydration and persists
only device-local state. The root error boundary owns only tree recovery.

`DiscoveryProvider` keeps the live search in the application stack and stores
the one followed search under `openings:followed-search` in AsyncStorage. The
version-1 record contains country, work models and technologies. It excludes
search text and device history. Saving or removing a search takes effect once
the write succeeds. New matches use the previous visit, viewed IDs and followed
criteria, independently of notification consent.

## Ownership order

1. Derive values from props, platform state, route parameters, or existing state.
2. Keep ephemeral interaction state in the lowest component or hook that needs it.
3. Lift state only to the nearest shared owner when siblings must coordinate.
4. Use context for stable cross-cutting values consumed by distant descendants.
5. Introduce persisted storage only for an approved durable user need.
6. Keep fetched opportunity state in TanStack Query and expose the single catalog
   contract to its three distant consumers.

Context is not a replacement for a query cache or a general global store. Do not
introduce a state library before the product has a concrete state lifecycle that
React state and focused contexts cannot represent clearly.

## Derived state and effects

Calculate inexpensive display values during render. Memoize only for meaningful
computation or a referential contract. Do not mirror props or derived values into
state.

Effects synchronize with external systems such as device appearance, AppState,
storage, native subscriptions, timers, or abortable requests. Include every reactive
dependency and clean up every subscription, timer, or request. Event-driven state
changes belong in event handlers rather than effects.

## Device-local state

Saved jobs, viewed timestamps, previous-visit state, locale selection, and appearance
preference remain local to the device. Malformed, missing, or unsupported stored
values resolve to their safe defaults. There is no account or synchronization path.

## Remote state

Opportunity features represent initial loading, incremental loading, refresh,
empty, offline, error, and success explicitly. Request owners must cancel obsolete
work and prevent stale responses from overwriting a newer query. Do not fabricate
fallback opportunities when the public data source fails.

## Author blocking

`BlockedAuthorsProvider` stores normalized GitHub author handles at
`openings:blocked-authors` in AsyncStorage. Blocking and restoration commit storage
before updating visible state, serialize writes, and surface failures to the user.
Saved IDs remain untouched. The catalog derives an immutable filtered array for
all job, author, related-job, community-job, and saved-list consumers. It withholds
all opportunities until block hydration finishes, including cached query results.
Unreadable preferences fail closed through the localized app error boundary.
The navigation drawer exposes blocked authors and individual restore controls.

The navigation drawer exposes a native optional-analytics control independent of
the website/WebView preference. Withdrawal persists denied consent, opts out the
native Mixpanel client, clears its retained identity, and disconnects product-event
forwarding without touching saved jobs. A cancelled initialization cannot opt back
in after withdrawal; a later explicit grant waits for that initialization to settle.

Analytics withdrawal stops native tracking immediately. If saving denial fails, denial remains cached for the current session and the drawer offers a localized retry; it does not claim the preference will survive restart. Consent reads cannot overwrite newer choices, and a later withdrawal cancels queued initialization attempts.
