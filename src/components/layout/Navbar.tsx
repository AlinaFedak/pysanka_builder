'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { usePreferences } from '@/context/PreferencesContext';

export function Navbar() {
	const pathname = usePathname();
	const { lang, setLang, theme, toggleTheme } = usePreferences();

	const navLinks = [
		{ href: '/', labelUk: 'Головна', labelEn: 'Home' },
		{ href: '/create', labelUk: 'Конструктор', labelEn: 'Builder' },
		{ href: '/symbols', labelUk: 'Символи', labelEn: 'Symbols' },
		{ href: '/gallery', labelUk: 'Галерея', labelEn: 'Gallery' },
	];

	return (
		<header className="sticky top-0 z-40 border-b border-amber-200/80 bg-white/95 backdrop-blur-sm dark:border-stone-700 dark:bg-[#2c2825]/95">
			<nav className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3">
				<Link
					href="/"
					className="text-lg font-extrabold tracking-tight text-amber-900 dark:text-amber-400"
				>
					{lang === 'en' ? 'Pysankar' : 'Писанкар'}
				</Link>

				<div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
					{navLinks.map((link) => {
						const isActive =
							link.href === '/'
								? pathname === '/'
								: pathname === link.href || pathname.startsWith(`${link.href}/`);

						return (
							<Link
								key={link.href}
								href={link.href}
								className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition sm:px-3 sm:text-sm ${
									isActive
										? 'bg-amber-700 text-white'
										: 'text-stone-700 hover:bg-amber-50 hover:text-amber-950 dark:text-stone-200 dark:hover:bg-[#38332e] dark:hover:text-amber-300'
								}`}
							>
								{lang === 'en' ? link.labelEn : link.labelUk}
							</Link>
						);
					})}

					<button
						type="button"
						role="switch"
						aria-checked={lang === 'en'}
						onClick={() => setLang(lang === 'uk' ? 'en' : 'uk')}
						className="relative ml-1 inline-flex h-8 w-[68px] shrink-0 cursor-pointer items-center rounded-full border border-stone-300 bg-stone-100 p-0.5 transition-colors hover:border-amber-500 dark:border-stone-600 dark:bg-[#23201d]"
						title={lang === 'en' ? 'Switch to Ukrainian' : 'Перемкнути на англійську'}
						aria-label="Language switch"
					>
						<span
							className={`absolute top-0.5 left-0.5 h-[26px] w-[30px] rounded-full bg-amber-700 shadow-sm transition-transform duration-200 ${
								lang === 'en' ? 'translate-x-[32px]' : 'translate-x-0'
							}`}
						/>
						<span
							className={`relative z-10 w-1/2 text-center text-[11px] font-bold transition-colors ${
								lang === 'uk' ? 'text-white' : 'text-stone-600 dark:text-stone-400'
							}`}
						>
							UA
						</span>
						<span
							className={`relative z-10 w-1/2 text-center text-[11px] font-bold transition-colors ${
								lang === 'en' ? 'text-white' : 'text-stone-600 dark:text-stone-400'
							}`}
						>
							EN
						</span>
					</button>

					<button
						type="button"
						role="switch"
						aria-checked={theme === 'dark'}
						onClick={toggleTheme}
						className="relative inline-flex h-8 w-[64px] shrink-0 cursor-pointer items-center rounded-full border border-stone-300 bg-stone-100 p-0.5 transition-colors hover:border-amber-500 dark:border-stone-600 dark:bg-[#23201d]"
						title={
							theme === 'dark'
								? lang === 'en'
									? 'Switch to light mode'
									: 'Увімкнути світлу тему'
								: lang === 'en'
									? 'Switch to dark mode'
									: 'Увімкнути темну тему'
						}
						aria-label="Theme switch"
					>
						<span
							className={`absolute top-0.5 left-0.5 h-[26px] w-[28px] rounded-full bg-amber-700 shadow-sm transition-transform duration-200 ${
								theme === 'dark' ? 'translate-x-[30px]' : 'translate-x-0'
							}`}
						/>
						<span className="relative z-10 w-1/2 text-center text-xs leading-none">
							☀️
						</span>
						<span className="relative z-10 w-1/2 text-center text-xs leading-none">
							🌙
						</span>
					</button>
				</div>
			</nav>
		</header>
	);
}

export function Footer() {
	const { lang } = usePreferences();

	return (
		<footer className="border-t border-stone-200 bg-white py-4 text-center text-xs text-stone-500 dark:border-stone-700 dark:bg-[#2c2825] dark:text-stone-400">
			{lang === 'en'
				? 'Pysankar Project • Interactive Pysanka Builder'
				: 'Проєкт «Писанкар» • Інтерактивний конструктор писанок'}
		</footer>
	);
}
