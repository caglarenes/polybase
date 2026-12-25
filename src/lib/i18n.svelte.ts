/**
 * Languages. English is the reference: the compiler reports every text a translation leaves out.
 * Texts live next to the code that shows them: src/lib/messages.ts and each game's messages.ts.
 *
 * To add a language: list it here and in CFBundleLocalizations (ios/App/App/Info.plist), then run
 * `pnpm check` and translate what it asks for.
 */
import { readSetting, writeSetting } from './storage.ts';

export const LOCALES = { en: 'English', tr: 'Türkçe' } as const;
export type Locale = keyof typeof LOCALES;

const isLocale = (value: string | null | undefined): value is Locale =>
	value != null && Object.hasOwn(LOCALES, value);

/** The player's choice, else the first device language we speak, else English. */
function initialLocale(): Locale {
	const saved = readSetting('locale');
	if (isLocale(saved)) return saved;
	return navigator.languages.map((tag) => tag.split('-')[0]).find(isLocale) ?? 'en';
}

let locale = $state<Locale>(initialLocale());

export const i18n = {
	get locale(): Locale {
		return locale;
	},
	set locale(next: Locale) {
		locale = next;
		writeSetting('locale', next);
	}
};

/** Texts, or functions that build one: `solvedIn: (time: string) => ...`. */
type Texts = Record<string, string | ((...args: never[]) => string)>;

/**
 * Declares texts in every language and returns a getter for the current one. Call it where the
 * text is shown, `t().title`, so the screen follows a change of language.
 */
export function messages<T extends Texts>(
	en: T,
	others: Record<Exclude<Locale, 'en'>, NoInfer<T>>
): () => T {
	const all = { en, ...others } as Record<Locale, T>;
	return () => all[locale];
}
