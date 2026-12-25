# Pixi Game Template

A small, readable starting point for games that run from one codebase on the **web, Android and iOS**.
The menus and buttons are Svelte, the game itself is drawn by PixiJS, and Capacitor wraps the same build into native apps.

Light and dark mode, several languages, ads, one in-app purchase, layouts for phones, tablets and desktops, and two complete example games are already in place.

![The lobby with its two example games](docs/lobby.jpg)

| Sudoku: 2D with PixiJS | Rubik's cube: 3D with @pixi/3d | Held sideways, in dark mode |
| --- | --- | --- |
| <img src="docs/sudoku.png" width="240" alt="Sudoku on a phone"> | <img src="docs/rubik.png" width="240" alt="Rubik's cube on a phone"> | <img src="docs/sideways.png" width="420" alt="Rubik's cube on a phone held sideways, in dark mode"> |

The games are examples to learn from, and each one can be deleted in three steps.

**Built with** SvelteKit 3 (Svelte 5 runes), Tailwind 4, PixiJS 8.24, @pixi/3d 0.2, Capacitor 9, TypeScript 7.1 and Vite+.

## Contents

1. [Quick start](#quick-start)
2. [Start your own project](#start-your-own-project)
3. [Add a game](#add-a-game)
4. [Remove an example game](#remove-an-example-game)
5. [Run on a phone](#run-on-a-phone)
6. [Publish](#publish)
7. [How it works](#how-it-works)
8. [Colours, dark mode and languages](#colours-dark-mode-and-languages)
9. [Ads](#ads)
10. [In-app purchase](#in-app-purchase)
11. [Notes on the toolchain](#notes-on-the-toolchain)
12. [License](#license)

## Quick start

You need Node 24.11 or newer and pnpm 12.

```bash
pnpm install
pnpm dev        # http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `pnpm dev` | Development server with hot reload, also reachable from phones on the same network |
| `pnpm check` | Type check, including `.svelte` files |
| `pnpm lint` | Oxlint |
| `pnpm build` | Production build into `build/` |
| `pnpm preview` | Serves that build locally |
| `pnpm cap:sync` | Builds and copies the result into `android/` and `ios/` |
| `pnpm cap:android`, `pnpm cap:ios` | Opens the native project in Android Studio or Xcode |

## Start your own project

1. On GitHub choose **Use this template → Create a new repository**, then clone it and run `pnpm install`.

2. Give it your own name and app ID. The app ID identifies your app in the stores and cannot change after the first release. Use letters, digits and dots only.

   ```bash
   export APP_ID=com.acme.mygame APP_NAME="My Game" PACKAGE=my-game

   git grep -lE 'com\.example\.pixigame|Pixi Game Template|pixi-game-template' -- ':!README.md' \
     | xargs perl -pi -e 's/com\.example\.pixigame/$ENV{APP_ID}/g; s/Pixi Game Template/$ENV{APP_NAME}/g; s/pixi-game-template/$ENV{PACKAGE}/g'

   JAVA=android/app/src/main/java
   mkdir -p "$JAVA/$(echo $APP_ID | tr . /)"
   git mv $JAVA/com/example/pixigame/MainActivity.java "$JAVA/$(echo $APP_ID | tr . /)/"
   ```

3. Check that everything still works: `pnpm check && pnpm cap:sync`.

4. Choose your [colours and languages](#colours-dark-mode-and-languages).

5. Replace the app icon, a cube for now:

   | Where | File |
   | --- | --- |
   | Web | `static/favicon.svg` |
   | iOS | `ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png`, 1024 × 1024 pixels without transparency |
   | Android | `mipmap-*` in `android/app/src/main/res`. In Android Studio, *New → Image Asset* makes all sizes from one picture |

   The launch screen is plain paper colour, so it needs no picture.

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

- **Rules in their own file.** `sudokuLogic.ts` and `cubeLogic.ts` know nothing about Pixi or the screen, so they are easy to test and reuse.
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
- **Android** needs Android Studio with JDK 21 or newer. `pnpm cap:android`, pick a device, press Run. Meant for Android 8 and newer. The Android app has not been built and tried yet since the last round of changes; the iOS app has, in the simulator.

Commit the `android/` and `ios/` folders: they are ordinary projects that you may edit. The web files copied into them are ignored by git.

## Publish

**Web.** `pnpm build` produces static files in `build/` that any static host can serve. It is a single-page app, so the host has to answer unknown paths such as `/sudoku` with `index.html`. Most hosts call this an SPA fallback or a rewrite rule.

**App stores.** Before the first release:

- [ ] Your own app ID, name and icon ([Start your own project](#start-your-own-project))
- [ ] Your own ad IDs, or no ads ([Ads](#ads))
- [ ] The product in both stores, or no purchase ([In-app purchase](#in-app-purchase))
- [ ] The version number: `MARKETING_VERSION` and `CURRENT_PROJECT_VERSION` in Xcode, `versionName` and `versionCode` in `android/app/build.gradle`
- [ ] `pnpm check && pnpm lint && pnpm cap:sync`
- [ ] iOS: *Product → Archive* in Xcode, then upload
- [ ] Android: *Build → Generate Signed App Bundle* in Android Studio, then upload the `.aab`. Keep the signing key out of the repository; `*.jks` and `*.keystore` are ignored.

## How it works

```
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
- **`@pixi/3d`** is the package for PixiJS 8. The older `pixi3d` stops at PixiJS 7.
- **Capacitor's `SystemBars`** replaces the status bar plugin. It also provides the safe-area sizes on Android, where `env()` is unreliable.
- **A Pixi workaround.** `PixiController` binds an empty texture to texture units 16 and up, which silences warnings on some Android GPUs in Pixi 8.24 ([pixijs#12499](https://github.com/pixijs/pixijs/issues/12499)).

## License

[MIT](LICENSE). Use it for anything, commercial games included.
