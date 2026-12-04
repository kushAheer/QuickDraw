import {
	createContext,
	useContext,
	useLayoutEffect,
	useState,
} from "react";
import type { ReactNode } from "react";

export type Theme = "dark" | "light";

type ThemeContextValue = {
	theme: Theme;
	toggle: () => void;
};

export const THEME_STORAGE_KEY = "quickdraw-theme";

const ThemeContext = createContext<ThemeContextValue | null>(null);

const readStoredTheme = (): Theme =>
	window.localStorage.getItem(THEME_STORAGE_KEY) === "light"
		? "light"
		: "dark";

export function ThemeProvider({ children }: { children: ReactNode }) {
	const [theme, setTheme] = useState<Theme>(readStoredTheme);

	// The document element carries the theme so every page, the page body and
	// native controls (scrollbars, selects) follow the same mode.
	useLayoutEffect(() => {
		document.documentElement.dataset.theme = theme;
		window.localStorage.setItem(THEME_STORAGE_KEY, theme);
	}, [theme]);

	return (
		<ThemeContext.Provider
			value={{
				theme,
				toggle: () =>
					setTheme((current) => (current === "dark" ? "light" : "dark")),
			}}
		>
			{children}
		</ThemeContext.Provider>
	);
}

export function useTheme() {
	const context = useContext(ThemeContext);
	if (!context) {
		throw new Error("useTheme must be used inside a ThemeProvider");
	}
	return context;
}

export function ThemeToggle({ className }: { className?: string }) {
	const { theme, toggle } = useTheme();
	return (
		<button
			type="button"
			className={className ? `theme-toggle ${className}` : "theme-toggle"}
			onClick={toggle}
			aria-pressed={theme === "light"}
			aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
		>
			<span aria-hidden="true">{theme === "dark" ? "☀" : "☾"}</span>
			{theme === "dark" ? "Light" : "Dark"}
		</button>
	);
}
