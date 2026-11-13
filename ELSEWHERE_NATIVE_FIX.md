# Elsewhere — original-demo native rebuild

This replaces the earlier inaccurate app screens. The authority is your uploaded
`elsewhere-prototype-main/index.html`, not a generic UI, Figma reconstruction, or
redesign. It runs as React Native components inside your official course starter.
There is no WebView or HTML rendering in the mobile app.

## Install into the project you already use

1. Stop the running Expo server with Control+C.
2. Unzip `elsewhere-demo-native-fix.zip` in Downloads.
3. Run this in Mac Terminal from any directory:

```bash
bash "$HOME/Downloads/elsewhere-demo-native-fix/install-into-starter.sh"
```

The installer targets your existing folder:
`~/Downloads/cs147l-final-project-starter-v2`.
It backs up the files it replaces, copies the corrected native source and images,
installs compatible font/SVG dependencies, runs a real project TypeScript check and
35 model/source tests, then starts Expo with its cache cleared.

It leaves `.git`, the repository remote, `app.json`, `eas.json`, `.nvmrc`,
`tsconfig.json`, `src/app/_layout.tsx`, environment files, and the course's
Expo/React/React Native version declarations alone. It does not commit or push.
The backup path is printed before dependencies are installed.

If a step fails, it stops; send the full error instead of running later commands.
To target a different EXISTING copy of the course starter, pass its quoted folder
path as the script's first argument. Do not run the installer inside its own source
folder. This download also contains the original starter configuration for review;
its package.json intentionally starts with the original dependency set. The
installer adds the extra dependencies to your existing project.

## What was ported

All 21 original screen states: login, interests, friend onboarding, home, discover,
activity details, solo confirmation, hangout choice, circle selection, matching,
no-match fallback, meetup, budget, budget editor, budget confirmation, friends,
circles, circle editor, circle confirmation, profile, and interest editing.

The implementation uses the original CSS measurements and copy, the original 25
embedded images, all 36 original SVG icon shapes, and the real vector logo. Photos
are decoded to lossless PNG from the source images; this does not add resolution.
The no-match state uses the source design's partial desaturation. DM Sans and DM
Serif Display load from their npm packages rather than falling back silently to
system fonts. No font binaries are distributed in this ZIP.

The login uses the demo's café photograph, plum heading, compact labeled fields,
light-pink primary button with dark text, and understated create-account link.
Navigation order is Home / Discover / Circles / Budget / Profile. The map is the
original illustration redrawn with native SVG, not a substitute commercial map.
The original web demo's fake status bar is NOT drawn into the app: the app respects
real device status bars and safe areas. Headings use measured native font widths
to reproduce the original balanced wrapping at different phone widths.

## Functionality and deliberate limits

The three central demo tasks work with local session data: find something to do
in a free hour; plan around the budget; choose friends through social circles.
Search, filters, interests, budget edits, membership edits, solo/friend plans,
matching fallback, calendar flags, profile history and settings use the original
fixture-based behavior. Edits have separate drafts; cancel does not save them.
Repeated confirmation taps cannot create duplicate plans or budget charges.
Matching callbacks are ignored after cancellation. The native share sheet is used.

Like your original demo, this is NOT a live service. Login and signup do not create
accounts. Friends, availability, dates, venues and estimated prices are fixtures.
The calendar and notification controls update the prototype state only. Reset,
calendar and notification actions explicitly acknowledge this in their feedback.
No password reset emails, real calendar writes, notifications or directions are
sent. No credentials are sent to a backend. Reloading restarts the seeded session.

This visual correction does not finish all CS 147L technical requirements. It has
no Supabase persistence, live external-data integration, production authentication,
or tested standalone iOS/Android build. Internal screen history is implemented in
native state within the existing Expo Router route; it is not proof of satisfying
the course's complex-navigation requirement. Those are separate implementation
steps, not features silently claimed here.

## Checks actually performed before delivery

- All native TS/TSX modules parsed without syntax diagnostics.
- The standalone state model and text-balancing helper passed strict TypeScript
  compilation with the compiler available in the build environment.
- 35 automated tests passed: original fixtures, validation, onboarding, filters,
  ranking, solo/friend confirmation, no-match recovery, matching cancellation,
  duplicate-action guards, budgets, circle drafts, profile behavior, heading
  balancing, and bundled-asset existence.
- All 21 screens rendered without JavaScript errors in an offline layout harness.
  The harness translated the actual native component tree to browser elements and
  compared it with the original HTML at matching dimensions. It is NOT React
  Native Web, Yoga, Expo, an emulator, or an iPhone. Offline screenshots used the
  same fallback fonts on both sides because the Google font files could not be
  downloaded in this environment. They validate source layout and assets, not
  final native font metrics or pixel-perfect device rendering.
- The installer passed shell syntax validation and an isolated copy/backup test.

Full app dependency installation and Expo/device testing could not be performed in
this environment because npm downloads were unavailable. Consequently the complete
app has NOT been certified TypeScript-clean against the actual installed SDK, nor
claimed visually identical on hardware. The installer runs the real dependency
installation and full TypeScript check on your Mac before starting Expo. iOS and
Android still need an actual device comparison, including text scaling, keyboard
behavior, safe areas and screen sizes.

## File organization

- `src/app/index.tsx`: fonts, safe-area provider, app entry.
- `src/elsewhere/ElsewhereApp.tsx`: the 21 original screens and native actions.
- `src/elsewhere/theme.ts`: exact source colors and font aliases.
- `src/elsewhere/ui.tsx`: shared native elements and measured headings.
- `src/elsewhere/balanced.ts`: testable balanced-wrap helper.
- `src/elsewhere/icons.tsx`: original vector shapes, not replacement emoji.
- `src/elsewhere/assets.ts` and `assets/places/`: original image mapping.
- `src/elsewhere/maps.tsx`: original illustrated native-SVG maps.
- `src/elsewhere/model.ts`: original fixtures and testable state transitions.
- `scripts/test-prototype.cjs`: run with `node scripts/test-prototype.cjs` after
  the course dependencies are installed.

## Rollback without changing Git history

Your original files remain in the backup folder printed by the installer. Restore
its `src`, `assets/places`, `package.json` and `package-lock.json` to their original
locations, then run `npm install`. Do not delete `.git`, run `git reset --hard`, or
force-push to undo this installation. A normal Git diff also shows the changes.
