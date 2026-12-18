# Foundations and Components

> Translate shared Openings design foundations into native component contracts.

## Typography

Figtree owns display, interface, and body roles. Geist Mono owns tabular result
counts, repository identifiers, and other technical metadata. Both families are
bundled through the Expo font plugin in regular, medium, and semibold weights.
Build hierarchy with scale, spacing, and tonal contrast rather than maximum weight.

Text must respect system font scaling and remain usable with long translations.
Technical identifiers and compact version or source metadata may use the shared mono
role.

## Color

Components consume semantic theme roles from `@openingshq/design-tokens`:

- canvas and paper establish surface hierarchy;
- foreground, muted foreground, and subtle foreground establish text hierarchy;
- line provides low-contrast structural boundaries;
- primary and primary foreground define the prioritized action;
- primary deep supports accessible accent text in the light theme;
- supporting editorial and semantic roles remain distinct.

Do not repeat primitive hex values in application components. Light and dark themes
use the same role names with purpose-built values.

## Spacing, shape, and elevation

Use the shared 4-point rhythm and semantic spacing values. Maintain at least a
44-point touch target even when the visible control is smaller. Compact controls,
cards, large panels, and pills use their shared radius roles rather than arbitrary
per-screen values.

NativeWind resolves `rem` with a 16-point baseline so conventional Tailwind spacing
matches the responsive web surface (`px-4` is 16 points and `h-11` is 44 points).
Raw spacing primitives from the public token package are namespaced as `space-*`
utilities and must not replace Tailwind's numeric scale.

Default boundaries are 1-point low-contrast hairlines. Diffuse elevation belongs to
dialogs, sheets, menus, and other truly floating native surfaces. Content hierarchy
should not depend on a stack of nested cards.

## Component states

Every reusable interactive component must account for its applicable states:

- default and pressed;
- focused or screen-reader selected;
- disabled;
- loading;
- validation error or destructive intent;
- light and dark themes;
- reduced motion;
- large text and translated labels.

State cannot rely on color alone. Pair color with text, iconography, structure, or
native accessibility state.

## Content patterns

The application header shows the canonical monochrome Openings wordmark, the
Star on GitHub link and a 44-point menu trigger. The menu leads to browsing,
saved jobs, new matches, sharing and preferences. Its footer includes project
support. Appearance and language controls live inside Preferences.

Jobs puts the title and local collections above search and the filter control.
Quick choices use the available data. Selected criteria become removable chips.
The filter sheet groups work model, seniority, technology and country first.
Additional criteria remain accessible through More filters. Results pair a
localized count with a sort control.

Cards lead with the role and save control. Community and author links open
their native profiles independently. The remaining facts use work model,
seniority, location, technology and a short publication date when available.
Saving shows a confirmation with undo and a link to saved jobs.

When a followed search has unviewed matches since the previous visit, Jobs
shows a dismissible callout leading to New for you. The dedicated route lets
the user manage the local search.

Job details use a Back, Actions and Save header, community identity, a 31-point
title and a fixed safe-area dock that opens the original listing. Data sources
show verification availability, publication time, source count, field provenance
and source links. Profiles link to GitHub and list the matching publications.

Lucide React Native is the application icon language. Use the icon that matches the
responsive web surface, an explicit semantic color, and a consistent 1.8 stroke.
Do not introduce Feather or platform-specific substitute glyphs in product UI.

## Accessibility and motion

Use explicit labels and hints, logical reading order, minimum touch targets, visible
focus where applicable, and announcements for meaningful asynchronous results.
Respect safe areas and keyboard geometry. Restore focus after dismissing a modal or
sheet when the native navigation primitive does not do so automatically.

Motion explains continuity, orientation, or feedback. Prefer short opacity and small
transform transitions. Remove non-essential translation, stagger, parallax, and
loops when reduced motion is enabled.
