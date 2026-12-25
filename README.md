<img src="static/favicon.svg" width="72" alt="">

# Polybase

One codebase for apps and games on the **web, Android and iOS**: a small, readable starting point.
Menus and pages are Svelte, games are drawn by PixiJS in 2D or 3D, and Capacitor wraps the same build into native apps.

Light and dark mode, several languages, ads, one in-app purchase, layouts for phones, tablets and desktops, and two complete example games are already in place.

![The lobby with its two example games](docs/lobby.jpg)

| Sudoku: 2D with PixiJS | Rubik's cube: 3D with @pixi/3d | Held sideways, in dark mode |
| --- | --- | --- |
| <img src="docs/sudoku.png" width="240" alt="Sudoku on a phone"> | <img src="docs/rubik.png" width="240" alt="Rubik's cube on a phone"> | <img src="docs/sideways.png" width="420" alt="Rubik's cube on a phone held sideways, in dark mode"> |

The games are examples to learn from, and each one can be deleted in three steps.

**Built with** SvelteKit 3 (Svelte 5 runes), Tailwind 4, PixiJS 8.24, @pixi/3d 0.2, Capacitor 9, TypeScript 7.1 and Vite+.

## Contents

1. [What it is for](#what-it-is-for)
2. [How light it is](#how-light-it-is)
3. [Quick start](#quick-start)
4. [Start your own project](#start-your-own-project)
5. [Add a game](#add-a-game)
6. [Remove an example game](#remove-an-example-game)
7. [Run on a phone](#run-on-a-phone)
8. [Check your changes](#check-your-changes)
9. [Publish](#publish)
10. [How it works](#how-it-works)
11. [Colours, dark mode and languages](#colours-dark-mode-and-languages)
12. [Ads](#ads)
13. [In-app purchase](#in-app-purchase)
14. [Notes on the toolchain](#notes-on-the-toolchain)
15. [License](#license)

## What it is for

Small games and apps need the same things over and over: menus, settings, languages, dark mode, a canvas that is sharp on every screen, a way into the app stores, and a way to earn money. This template has them ready and working, so you can begin with your own idea.

It fits you if you like web tools and want to make puzzle, board, card, word or other casual games in 2D, or with a few 3D objects.

- **Every part does what it is good at.** Menus and buttons are ordinary web pages, so text, layout and accessibility come for free. Only the game itself runs on the GPU.
- **One codebase.** A new game or page appears on the web, on Android and on iOS at once. On a computer it runs in the browser.
- **Apps too.** An ordinary screen is one Svelte file, for example `src/routes/about/+page.svelte`, and loads no graphics engine. Without any game, Polybase is a light base for an app.
- **Made to be read.** There is no editor and no hidden magic, just short files with comments. What you don't need, you can delete.

It is not a full game engine. There is no scene editor, physics, sound, multiplayer or saved progress. For a large 3D world, take Unity, Godot or Unreal.

## How light it is

| Opened first | Download, compressed |
| --- | --- |
| Lobby | 63 kB |
| Sudoku | 212 kB |
| Rubik's cube | 334 kB |

- **You load what you play.** The lobby contains no PixiJS, a 2D game loads no 3D code, and the web version never fetches the ad and purchase plugins.
- **Little code of its own.** The reusable engine is about 390 lines of TypeScript. Everything together, with both games, is about 4,100.
- **Small app.** The iPhone app takes about 11 MB on the device, Google's ad library included.
- **Quiet when nothing happens.** The examples draw a frame only when something has changed. For a Sudoku board nobody touches, that brought processor use down from 18% to 4% of a core.
- **Quick to work with.** `pnpm ready` runs every check, all tests and a full build in about three seconds, and in about one second when little has changed.

<sub>Measured in December 2026 with the production build. Processor use and times are from an Apple M5.</sub>

## Quick start

You need Node 24.11 or newer and pnpm 12.

```bash
pnpm install
pnpm dev        # http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `pnpm dev` | Development server with hot reload, also reachable from phones on the same network |
| `pnpm ready` | Everything below up to `build` in one go. Run it before you commit |
| `pnpm format` | Formats the code |
| `pnpm lint` | Looks for likely mistakes |
| `pnpm check` | Type check, including `.svelte` files |
| `pnpm test` | Tests of the game rules |
| `pnpm build` | Production build into `build/` |
| `pnpm preview` | Serves that build locally |
| `pnpm cap:sync` | Builds and copies the result into `android/` and `ios/` |
| `pnpm cap:android`, `pnpm cap:ios` | Opens the native project in Android Studio or Xcode |

## Start your own project

1. On GitHub choose **Use this template → Create a new repository**, then clone it and run `pnpm install`.

2. Give it your own name and app ID. The app ID identifies your app in the stores and cannot change after the first release. Use letters, digits and dots only.

   ```bash
   export APP_ID=com.acme.mygame APP_NAME="My Game" PACKAGE=my-game

   git grep -li polybase -- ':!README.md' | xargs perl -pi -e \
     's/(com\.example\.polybase)|(Polybase)|polybase/$1 ? $ENV{APP_ID} : $2 ? $ENV{APP_NAME} : $ENV{PACKAGE}/ge'

   JAVA=android/app/src/main/java
   mkdir -p "$JAVA/$(echo $APP_ID | tr . /)"
   git mv $JAVA/com/example/polybase/MainActivity.java "$JAVA/$(echo $APP_ID | tr . /)/"
   ```

3. Check that everything still works: `pnpm check && pnpm cap:sync`.

4. Choose your [colours and languages](#colours-dark-mode-and-languages).

5. Replace the logo, a P made of game pieces for now:

   | Where | File |
   | --- | --- |
   | Web | `static/favicon.svg` |
   | iOS | `ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png`, 1024 × 1024 pixels without transparency |
   | Android | `drawable/ic_launcher_foreground.xml` and `values/ic_launcher_background.xml` in `android/app/src/main/res`. In Android Studio, *New → Image Asset* makes both from your picture |

   The launch screen needs no picture: it is plain paper colour on iOS, and Android puts your icon on it.

6. Decide about [ads](#ads) and the [purchase](#in-app-purchase): put in your own IDs, or remove them.

## Add a game

A game is a folder in `src/lib/games`, a route, and one name in the lobby's list. As an example, here is a complete game in which a dot jumps away when you hit it.

**1. The events.** The game and its buttons only talk through these. `src/lib/games/dot/events.ts`

```ts
export interface DotEvents {
	// buttons -> game
	'dot:restart': void;
	// game -> buttons and labels
	'dot:score': { score: number };
}
```

**2. The game.** Extend `PixiController`. The constructor listens to the buttons, `onInit` builds the scene once, and `onLayout` places it whenever the available space changes. `src/lib/games/dot/DotController.ts`

```ts
import { Graphics, type Application } from 'pixi.js';
import type { EventBus } from '#lib/engine/EventBus.ts';
import { PixiController } from '#lib/engine/PixiController.ts';
import type { DotEvents } from './events.ts';

export class DotController extends PixiController {
	readonly #bus: EventBus<DotEvents>;
	#dot: Graphics | null = null;
	/** Position inside the playfield, 0..1, so it survives a resize. */
	#spot = { x: 0.5, y: 0.5 };
	#score = 0;

	constructor(bus: EventBus<DotEvents>) {
		super();
		this.#bus = bus;
		// `track` undoes the subscription when the player leaves the game.
		this.track(bus.on('dot:restart', () => this.#setScore(0)));
	}

	protected onInit(app: Application): void {
		const dot = new Graphics().circle(0, 0, 36).fill('#2fa36b');
		dot.eventMode = 'static';
		dot.cursor = 'pointer';
		dot.on('pointerdown', () => this.#hit());
		app.stage.addChild(dot);
		this.#dot = dot;
	}

	protected onLayout(): void {
		// `playfield` is the free area between the bars, already inside the safe area.
		const { x, y, width, height } = this.playfield;
		this.#dot?.position.set(x + width * this.#spot.x, y + height * this.#spot.y);
	}

	#hit(): void {
		this.#spot = { x: 0.1 + Math.random() * 0.8, y: 0.1 + Math.random() * 0.8 };
		this.onLayout();
		this.#setScore(this.#score + 1);
	}

	#setScore(score: number): void {
		this.#score = score;
		this.#bus.emit('dot:score', { score });
	}
}
```

**3. The texts.** English first, then every other language. `pnpm check` reports what a translation leaves out. `src/lib/games/dot/messages.ts`

```ts
import { messages } from '#lib/i18n.svelte.ts';

export const t = messages(
	{ title: 'Dot', description: 'Hit it before it gets away', score: 'Score', restart: 'Restart' },
	{
		tr: { title: 'Nokta', description: 'Kaçmadan yakala', score: 'Puan', restart: 'Baştan başla' }
	}
);
```

**4. The lobby tile.** The cover is any SVG or picture. Don't import Pixi in these two files, the lobby loads without it. `src/lib/games/dot/DotCover.svelte`

```svelte
<svg viewBox="0 0 100 70" aria-hidden="true">
	<circle cx="62" cy="34" r="24" fill="#15171c" />
</svg>
```

`src/lib/games/dot/info.ts`

```ts
import type { Game } from '../index.ts';
import DotCover from './DotCover.svelte';
import { t } from './messages.ts';

export const dot: Game = {
	path: '/dot',
	title: () => t().title,
	description: () => t().description,
	color: '#8fd9b6',
	cover: DotCover
};
```

**5. The page.** `GameStage` starts the game, stops it and gives it its space. You provide the bars around it. `src/routes/dot/+page.svelte`

```svelte
<script lang="ts">
	import { onDestroy } from 'svelte';
	import Button from '#lib/components/Button.svelte';
	import GameStage from '#lib/components/GameStage.svelte';
	import HudBar from '#lib/components/HudBar.svelte';
	import Stat from '#lib/components/Stat.svelte';
	import { EventBus } from '#lib/engine/EventBus.ts';
	import { DotController } from '#lib/games/dot/DotController.ts';
	import type { DotEvents } from '#lib/games/dot/events.ts';
	import { dot } from '#lib/games/dot/info.ts';
	import { t } from '#lib/games/dot/messages.ts';

	const bus = new EventBus<DotEvents>();
	let score = $state(0);
	bus.on('dot:score', (event) => (score = event.score));
	onDestroy(() => bus.clear());

	// A plain constant, not $state: Pixi objects stay outside Svelte's reactivity.
	const controller = new DotController(bus);
</script>

<GameStage {controller} color={dot.color}>
	{#snippet header()}
		<HudBar title={t().title}><Stat label={t().score} value={score} /></HudBar>
	{/snippet}
	{#snippet footer()}
		<div class="grid px-3 pb-3">
			<Button kind="game" onclick={() => bus.emit('dot:restart')}>{t().restart}</Button>
		</div>
	{/snippet}
</GameStage>
```

**6. The list.** Import `dot` in `src/lib/games/index.ts` and add it to `games`:

```ts
export const games: Game[] = [sudoku, rubik, dot];
```

That's all. It now runs on the web and in both apps, in light and dark mode and in every language.

For something bigger, follow the examples:

- **Rules in their own file.** `sudokuLogic.ts` and `cubeLogic.ts` know nothing about Pixi or the screen, so they are easy to test and reuse. Their tests are in the same folder.
- **Many labels.** When the bars show more than a value or two, collect them in a `hud.svelte.ts` like Sudoku does.
- **Battery.** By default every frame is drawn. If your game stands still most of the time, set `drawOnDemand = true` and call `this.redraw()` after each change, like both examples do.
- **Movement and clocks.** Add a function with `app.ticker.add(...)` and remove it in `onDestroy`. Use `ticker.deltaMS` for movement and `ticker.elapsedMS` for real time.
- **Dark mode.** The canvas background follows by itself. Read `this.theme` when you draw, and recolour in `onTheme()`.
- **A win.** `GameStage` shows its `result` snippet in place of the footer while `won` is true. `WinBanner` is made for it.
- **Sharp lines.** Pass coordinates through `this.snap(...)` to land on whole screen pixels.
- **3D.** `RubikController` shows a `View3D`, lights, a soft shadow that follows the shape of the cube (`shadowMaterial.ts`), an object the player turns by hand (`HandControls.ts`), light motion blur (`MotionBlur.ts`), and how to clean them up.

## Remove an example game

For example Sudoku:

1. Delete `src/lib/games/sudoku` and `src/routes/sudoku`.
2. Remove its import and its name from `src/lib/games/index.ts`.
3. Run `pnpm check`.

`src/lib/games/projection.ts` only serves the two example covers, so it can go with the last of them. If you drop the cube and don't need 3D, also run `pnpm remove @pixi/3d`.

## Run on a phone

**In the phone's browser:** run `pnpm dev` and open the "Network" address it prints on a phone in the same Wi-Fi.

**As an app:** run this after every change to the web code.

```bash
pnpm cap:sync
```

- **iOS** needs a Mac with Xcode. `pnpm cap:ios`, pick a simulator or your iPhone, press Run. For a real iPhone, choose your team once under *Signing & Capabilities*. Runs on iOS 16 and newer.
- **Android** needs Android Studio with JDK 21 or newer. `pnpm cap:android`, pick a device, press Run. Meant for Android 8 and newer. So far the Android app has been tried on a Samsung phone with Android 17, the iOS app in the simulator.

Commit the `android/` and `ios/` folders: they are ordinary projects that you may edit. The web files copied into them are ignored by git.

## Check your changes

`pnpm ready` checks format, likely mistakes and types, runs the tests and makes a build. Vite+ remembers which files each step has read, and skips the steps whose files have not changed. If it complains about the format, run `pnpm format`.

**Tests** sit next to the code they check, like `sudokuLogic.test.ts`. They cover the rules of both games and the `EventBus`. `vp test watch` repeats them while you type.

**On GitHub** two workflows run by themselves:

- `check.yml` does the same as `pnpm ready` for every push to `main` and every pull request.
- `android.yml` builds the Android app when the native project or the packages change. The finished `.apk` can be downloaded from the run's page, so you can try it on a phone without Android Studio. You can also start it by hand under *Actions*.

To do without them, delete `.github/workflows`.

## Publish

**Web.** `pnpm build` produces static files in `build/` that any static host can serve. It is a single-page app, so the host has to answer unknown paths such as `/sudoku` with `index.html`. Most hosts call this an SPA fallback or a rewrite rule.

**App stores.** Before the first release:

- [ ] Your own app ID, name and icon ([Start your own project](#start-your-own-project))
- [ ] Your own ad IDs, or no ads ([Ads](#ads))
- [ ] The product in both stores, or no purchase ([In-app purchase](#in-app-purchase))
- [ ] The version number: `MARKETING_VERSION` and `CURRENT_PROJECT_VERSION` in Xcode, `versionName` and `versionCode` in `android/app/build.gradle`
- [ ] `pnpm ready && pnpm cap:sync`
- [ ] The licenses: the build collects those of the bundled packages in `build/licenses.md`, which is also part of the apps. Link to `/licenses.md` from your credits or settings
- [ ] iOS: *Product → Archive* in Xcode, then upload
- [ ] Android: *Build → Generate Signed App Bundle* in Android Studio, then upload the `.aab`. Keep the signing key out of the repository; `*.jks` and `*.keystore` are ignored.

## How it works

```
.github/workflows/           checks on GitHub
src/
  app.css                    colours for light and dark, safe-area helpers, the `sideways` variant
  routes/
    +page.svelte             lobby (loads no Pixi)
    sudoku/  rubik/          one page per game
  lib/
    app.ts                   the name shown in the lobby and page titles
    i18n.svelte.ts           the languages
    messages.ts              texts of the lobby and the shared components
    storage.ts               the player's settings
    engine/                  the reusable part, plain TypeScript
      PixiController.ts      starts, resizes, pauses and destroys a Pixi app
      EventBus.ts            typed messages between a game and its buttons
      rendererPreference.ts  WebGL or WebGPU
      resolution.ts          the screen's pixel ratio
      theme.ts               background colour for light and dark
    games/
      index.ts               the list the lobby shows
      sudoku/  rubik/        everything that belongs to one game
    components/              GameStage, HudBar, Stat, WinBanner, Button, setting rows
    state/
      engine.svelte.ts       what the engine reports: open scenes, renderer, last error
      theme.svelte.ts        auto, light or dark
    platform/
      native.ts              vibration, back button, system bars
      ads.svelte.ts          AdMob
      purchases.svelte.ts    App Store and Google Play
android/  ios/               native projects
```

```
 Svelte buttons ── commands ('sudoku:input') ──►  EventBus  ──►  controller (Pixi)
 Svelte labels  ◄── snapshots ('sudoku:state') ──  EventBus  ◄──  controller (Pixi)
```

- **Two layers.** The canvas fills the whole screen. The bars lie above it and only their buttons take touches.
- **Pixi stays out of Svelte.** Only plain data crosses the bus. Pixi objects in `$state` would be wrapped in proxies, which is slow and breaks them.
- **The engine stands alone.** `engine/` knows neither Svelte nor Capacitor, ads or any game. `GameStage` is the one place that ties them together.
- **A game exists before its picture.** The controller starts its state and listens to the buttons at once, and draws as soon as the GPU is ready. Nothing pressed in between is lost.
- **Layout is CSS.** `GameStage` measures the free area between the bars and hands it to the controller as `playfield`, so notches, bar heights and rotation need no code in the game. On a phone held sideways the bars move to the right of the game.
- **Leaving a game frees everything.** `destroy()` removes listeners, the scene and the GPU context. The lobby shows the number of open Pixi scenes, which should be 0.
- **Drawing on demand.** The two examples draw a frame only when something has changed, so a board nobody touches costs next to nothing.
- **3D costs what it shows.** The cube's blur is drawn only while a layer turns. It is skipped for players who ask their device for less motion, and switches itself off where it would cost frames.
- **Hidden means paused.** In a background tab, behind another app or under a full-screen ad, the ticker stops, and clocks and animations with it.
- **Sharp on every screen.** The canvas matches the screen's physical pixels exactly, even at fractional pixel ratios.
- **Settings, not saved games.** `storage.ts` uses `localStorage`, which a phone may clear when it runs out of space. Keep progress that matters in [`@capacitor/preferences`](https://capacitorjs.com/docs/apis/preferences).
- **WebGL first.** WebGPU can be chosen in the lobby or with `?renderer=webgpu`, and falls back to WebGL where it is missing, for example in many Android WebViews.

## Colours, dark mode and languages

**Colours and the display font** are in the `@theme` block of `src/app.css`, with the dark values right below it. Use the names, not the values: `bg-paper`, `text-ink`, `border-rule`. If you change the paper colour, change it in the places CSS can't reach too:

| Where | File |
| --- | --- |
| Pixi's background and the browser bar | `src/lib/engine/theme.ts` |
| iOS launch screen | `ios/App/App/Assets.xcassets/Paper.colorset` |
| Android launch screen | `colors.xml` in `values` and `values-night` in `android/app/src/main/res` |

Each game's own colour is in its `info.ts`; it stays the same in both modes.

**Dark mode** follows the device until the player chooses light or dark in the lobby.

**Languages** follow the device too, with English for all others. To add one, list it in `LOCALES` in `src/lib/i18n.svelte.ts` and in `CFBundleLocalizations` in `ios/App/App/Info.plist`, then run `pnpm check`: it names every text that still needs a translation. To keep only English, take `tr` out of both and out of every `messages.ts`, and leave an empty `{}` there.

## Ads

AdMob runs in the Android and iOS apps only; the web build never loads it.

- **Rewarded:** a Sudoku hint costs an ad. On the web hints are free.
- **Interstitial:** may appear when a new game starts after a solved one, at most every 2 minutes. Never when an unfinished game is thrown away.
- **No ad loaded:** the hint button is disabled and new games start right away.
- **Ads removed:** a player who bought [Remove ads](#in-app-purchase) gets no ads, and hints are free.

The template uses Google's public demo IDs, which only show test ads.

**To use your own**

1. Create the app and its ad units in AdMob. Put the unit IDs into `src/lib/platform/ads.svelte.ts` and the app IDs into `ios/App/App/Info.plist` (`GADApplicationIdentifier`) and `android/app/src/main/res/values/strings.xml` (`admob_app_id`).
2. Publish a GDPR message in AdMob. The app shows it at launch where it is required. You still have to add a button that calls `AdMob.showPrivacyOptionsForm()`.
3. Add the full `SKAdNetworkItems` list from [Google's iOS guide](https://developers.google.com/admob/ios/quick-start#update_your_infoplist) to `Info.plist`.
4. For personalised ads on iOS, add `NSUserTrackingUsageDescription` and an App Tracking Transparency prompt. The app does not ask for tracking now.

**To remove them**

Remove the [purchase](#in-app-purchase) as well, or give it something else to sell.

1. Run `pnpm remove @capacitor-community/admob` and delete `src/lib/platform/ads.svelte.ts`.
2. Run `pnpm check` and delete what the errors point to. In `GameStage` that is the line with `setPaused`. In the games it means: hints are free everywhere, and new games start without waiting.
3. Delete `GADApplicationIdentifier` and `SKAdNetworkItems` from `Info.plist`, `admob_app_id` from `strings.xml`, and the `com.google.android.gms.ads.APPLICATION_ID` entry from `AndroidManifest.xml`.
4. Run `pnpm cap:sync`.

## In-app purchase

The lobby offers one example product: a one-time purchase that removes the ads. It talks to the App Store and Google Play directly through [`@capgo/native-purchases`](https://github.com/Cap-go/capacitor-native-purchases), so it needs no server and no third-party account. The offer appears only in the apps, and only once the store knows the product.

**To sell it**

1. App Store Connect: create a **non-consumable** with the product ID `remove_ads`, and sign the agreement for paid apps.
2. Play Console: create a **one-time product** with the same ID and activate it. Google only answers once a build with billing has been uploaded to a test track.
3. Keep the *Restore purchase* button. Apple requires one.

**To try it without the App Store:** start the app from Xcode. The project uses `ios/App/Products.storekit`, a stand-in store with the product in it, and nothing is charged. *Debug → StoreKit → Manage Transactions* undoes a purchase.

**To sell something else,** follow `src/lib/platform/purchases.svelte.ts`. Ownership is read from the store on the device, which is fine for removing ads. Anything worth cheating for, such as coins or a subscription, should be checked on a server.

**To remove it**

1. Run `pnpm remove @capgo/native-purchases` and delete `src/lib/platform/purchases.svelte.ts`.
2. Run `pnpm check` and delete what the errors point to: the offer in the lobby, `initPurchases()` at launch, and the questions about `purchases.adsRemoved`.
3. In Xcode, delete `Products.storekit`, and set *Product → Scheme → Edit Scheme → Run → Options → StoreKit Configuration* to *None*.
4. Run `pnpm cap:sync`.

## Notes on the toolchain

Things that differ from older tutorials:

- **No `svelte.config.js`.** SvelteKit 3 is configured in `vite.config.ts`; the build stops if the old file exists.
- **`#lib`, not `$lib`.** The alias is defined under `imports` in `package.json`.
- **Strict TypeScript.** `tsconfig.json` adds the checks that `strict` leaves out. It has no `strict`, because that is the default since TypeScript 7.
- **Vite+.** `vp` is the command behind `pnpm dev`, `build` and `lint`. `pnpm-workspace.yaml` points every package that needs `vite` to the Vite+ core, so there is only one Vite.
- **Lint without type information.** Rules that need types can't read Svelte projects yet ([vite-plus#3476](https://github.com/voidzero-dev/vite-plus/issues/3476)). `pnpm check` finds type errors in all files.
- **New versions wait a day.** pnpm refuses packages younger than 24 hours, because most hacked releases are found by then. Exceptions are listed in `pnpm-workspace.yaml`.
- **"Packages awaiting approval"** after an install is about optional instructions for AI assistants that PixiJS ships. You can ignore it, or decide with `pnpm approve`.
- **`@pixi/3d`** is the package for PixiJS 8. The older `pixi3d` stops at PixiJS 7.
- **Capacitor's `SystemBars`** replaces the status bar plugin. It also provides the safe-area sizes on Android, where `env()` is unreliable.
- **A Pixi workaround.** `PixiController` binds an empty texture to texture units 16 and up, which silences warnings on some Android GPUs in Pixi 8.24 ([pixijs#12499](https://github.com/pixijs/pixijs/issues/12499)).

## License

[MIT](LICENSE). Use it for anything, commercial games included.
