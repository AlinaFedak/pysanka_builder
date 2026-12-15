'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

export type Language = 'uk' | 'en';
export type ThemeMode = 'light' | 'dark';

interface PreferencesContextValue {
	lang: Language;
	setLang: (lang: Language) => void;
	toggleLang: () => void;
	theme: ThemeMode;
	toggleTheme: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
	const [lang, setLangState] = useState<Language>('uk');
	const [theme, setThemeState] = useState<ThemeMode>('light');

		useEffect(() => {
		queueMicrotask(() => {
			const savedLang = localStorage.getItem('pysankar_lang');
			if (savedLang === 'en' || savedLang === 'uk') {
				setLangState(savedLang);
			}

			const savedTheme = localStorage.getItem('pysankar_theme');
			if (savedTheme === 'dark' || savedTheme === 'light') {
				setThemeState(savedTheme);
				document.documentElement.classList.toggle('dark', savedTheme === 'dark');
			}
		});
	}, []);

	const setLang = (nextLang: Language) => {
		setLangState(nextLang);
		localStorage.setItem('pysankar_lang', nextLang);
	};

	const toggleLang = () => {
		setLang(lang === 'uk' ? 'en' : 'uk');
	};

	const toggleTheme = () => {
		const nextTheme: ThemeMode = theme === 'light' ? 'dark' : 'light';
		setThemeState(nextTheme);
		localStorage.setItem('pysankar_theme', nextTheme);
		document.documentElement.classList.toggle('dark', nextTheme === 'dark');
	};

	return (
		<PreferencesContext.Provider value={{ lang, setLang, toggleLang, theme, toggleTheme }}>
			{children}
		</PreferencesContext.Provider>
	);
}

export function usePreferences() {
	const context = useContext(PreferencesContext);
	if (!context) {
		throw new Error('usePreferences має використовуватися всередині PreferencesProvider');
	}
	return context;
}
