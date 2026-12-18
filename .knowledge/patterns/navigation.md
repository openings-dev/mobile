# Navigation

> Keep Expo Router entries thin and native navigation behavior predictable.

## Router root

Expo Router scans only `src/app/routes`, configured through `app.json`. The root
redirects to `/jobs`. The invisible `(app)` group contains Jobs, Communities, and
Authors in a header-only stack. Root stack routes contain job, community, and author
details.

The header shows the Openings wordmark, the public GitHub link and the menu.
The menu switches catalogs, opens saved jobs and new matches, shares the current
search, and leads to device preferences. Appearance and language choices use a
single native modal host with the menu. The project link opens
`https://github.com/openings-dev/web`. Starring requires a separate action on GitHub.

The `(app)` stack also contains `/saved`, `/new`, `/follow`, and `/share`. These
routes share the current Jobs search while retaining their own local sort or draft
selections. Opening job or profile details pushes a native route so back navigation
returns to the same list.

Keep `android.predictiveBackGestureEnabled` disabled in the Expo configuration
and sync the manifest through the Expo plugin. With this version of React Native
the activity dispatcher callback only registers on Android 16 and newer.
On Android 15 the opt-in closed the activity instead of returning to results.
When upgrading, test system Back from a job with a filter active as well as the
in-app back button.

Route entries declare the route, receive parameters, and compose or export the
screen implementation. Screen UI,
queries, and interaction behavior remain under `src/app/<entity>/`.

## Route rules

- Use typed Expo Router APIs and validate every external parameter.
- Keep stable Openings identifiers in paths or parameters without translating them.
- Preserve direct links, refresh, back behavior, and platform-native gestures.
- Use navigation actions for destinations and `Pressable` for in-place actions.
- Use route replacement for the three main drawer destinations so catalog navigation does not
  accumulate a redundant back stack.
- Do not add a bottom navigator or expose catalog navigation outside the hamburger
  drawer unless a later product decision explicitly changes this contract.
- Do not hide product behavior inside `_layout.tsx` beyond global providers,
  navigation configuration, and recovery boundaries.
- Configure titles and accessibility labels through the active locale.

## Native behavior

Respect safe areas, status bars, hardware and predictive back, keyboard overlap,
modal dismissal, and focus restoration. A full-screen detail experience may require
a different native presentation from the web dialog while preserving the same
information hierarchy and source-of-truth action.

The job header contains Back, Actions and Save. The fixed action dock outside
the scroll area opens the original listing. The action sheet also offers sharing,
data sources, reporting, and blocking the author. The report sheet asks for the
reason and lets the user check the source before preparing an email.

Deep links and outbound GitHub links are security boundaries. Internal routes encode
stable IDs, repositories, and handles. External actions accept deliberate HTTPS
destinations only. The application scheme is `openings`.

## Listing safety actions

Job actions include a local author-block confirmation and reporting by email to
`support@openings.dev`. The report sheet displays selectable support address,
Openings URL, and original URL, so webmail and devices without an email client
remain supported. Opening a draft does not send a report. Report content and block
handles are not tracked. On iOS, secondary actions wait for native sheet dismissal
before presenting another sheet, alert, or share dialog.
