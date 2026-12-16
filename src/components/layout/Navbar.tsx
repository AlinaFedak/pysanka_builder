'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { usePreferences } from '@/context/PreferencesContext';
import { useAuth } from '@/context/AuthContext';
import { usePysanka } from '@/context/PysankaContext';
import { SaveModal } from '@/components/constructor/SaveModal';

function renderAvatarIcon(iconKey: string, fallbackLetter: string) {
	switch (iconKey) {
		case 'wheat':
			return (
				<svg
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					strokeWidth="2"
					strokeLinecap="round"
					strokeLinejoin="round"
					className="h-3.5 w-3.5"
				>
					<path d="M12 21V5" />
					<path d="M12 7c-2.5 0-4-1.5-4-3.5 2 0 4 1.5 4 3.5Z" />
					<path d="M12 7c2.5 0 4-1.5 4-3.5-2 0-4 1.5-4 3.5Z" />
					<path d="M12 11.5c-2.8 0-4.5-1.5-4.5-3.5 2.2 0 4.5 1.5 4.5 3.5Z" />
					<path d="M12 11.5c2.8 0 4.5-1.5 4.5-3.5-2.2 0-4.5 1.5-4.5 3.5Z" />
					<path d="M12 16c-2.8 0-4.5-1.5-4.5-3.5 2.2 0 4.5 1.5 4.5 3.5Z" />
					<path d="M12 16c2.8 0 4.5-1.5 4.5-3.5-2.2 0-4.5 1.5-4.5 3.5Z" />
				</svg>
			);
		case 'egg':
			return (
				<svg
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					strokeWidth="2"
					className="h-3.5 w-3.5"
				>
					<path d="M12 3C8.5 3 6 8.5 6 13.5C6 17.6 8.7 21 12 21C15.3 21 18 17.6 18 13.5C18 8.5 15.5 3 12 3Z" />
					<path d="M7.5 12H16.5" />
					<path d="M12 7V17" />
				</svg>
			);
		case 'ruzha':
		case 'star':
			return (
				<svg
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					strokeWidth="2"
					strokeLinecap="round"
					className="h-3.5 w-3.5"
				>
					<path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4" />
				</svg>
			);
		case 'sun':
			return (
				<svg
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					strokeWidth="2"
					strokeLinecap="round"
					className="h-3.5 w-3.5"
				>
					<circle cx="12" cy="12" r="4" />
					<path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
				</svg>
			);
		case 'oak':
		case 'leaf':
			return (
				<svg
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					strokeWidth="2"
					strokeLinecap="round"
					strokeLinejoin="round"
					className="h-3.5 w-3.5"
				>
					<path d="M12 20V8" />
					<path d="M12 4c-3.5 0-6 2.5-6 6 0 3 2.5 5 6 5s6-2 6-5c0-3.5-2.5-6-6-6Z" />
				</svg>
			);
		case 'wave':
			return (
				<svg
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					strokeWidth="2"
					strokeLinecap="round"
					className="h-3.5 w-3.5"
				>
					<path d="M3 9c3-3 6 3 9 0s6 3 9 0" />
					<path d="M3 15c3-3 6 3 9 0s6 3 9 0" />
				</svg>
			);
		default:
			return iconKey ? iconKey : fallbackLetter;
	}
}

export function Navbar() {
	const pathname = usePathname();
	const router = useRouter();
	const { lang, setLang, theme, toggleTheme } = usePreferences();
	const { user, displayName, avatarIcon, avatarColor, loading, signOut } = useAuth();
	const { state, dispatch } = usePysanka();

	const [pendingHref, setPendingHref] = useState<string | null>(null);
	const [isSaveOpen, setIsSaveOpen] = useState(false);

	const navLinks = [
		{ href: '/', labelUk: 'Головна', labelEn: 'Home' },
		{ href: '/create', labelUk: 'Конструктор', labelEn: 'Builder' },
		{ href: '/symbols', labelUk: 'Символи', labelEn: 'Symbols' },
		{ href: '/gallery', labelUk: 'Галерея', labelEn: 'Gallery' },
	];

	const hasUnsavedWork =
		pathname === '/create' && state.config.placedSymbols.length > 0;

	function navigateTo(href: string) {
		if (href === '/create') {
			dispatch({ type: 'RESET' });
			if (pathname !== '/create') {
				router.push('/create');
			}
			return;
		}
		router.push(href);
	}

	function handleNavClick(e: React.MouseEvent<HTMLAnchorElement>, href: string) {
		if (href === pathname && href !== '/create') {
			return;
		}

		if (hasUnsavedWork) {
			e.preventDefault();
			setPendingHref(href);
			return;
		}

		if (href === '/create') {
			e.preventDefault();
			dispatch({ type: 'RESET' });
			if (pathname !== '/create') {
				router.push('/create');
			}
		}
	}

	const initialLetter = (displayName || user?.email || 'U').charAt(0).toUpperCase();

	return (
		<>
			<header className="sticky top-0 z-40 border-b border-amber-200/80 bg-white/95 backdrop-blur-sm dark:border-stone-700 dark:bg-[#2c2825]/95">
				<nav className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3">
					{/* Ліва частина: логотип + слайдери мови та теми */}
					<div className="flex items-center gap-2 sm:gap-2.5">
						<Link
							href="/"
							onClick={(e) => handleNavClick(e, '/')}
							className="text-lg font-extrabold tracking-tight text-amber-900 dark:text-amber-400"
						>
							{lang === 'en' ? 'Pysankar' : 'Писанкар'}
						</Link>

						{/* Слайдер вибору мови UA / EN */}
						<button
							type="button"
							role="switch"
							aria-checked={lang === 'en'}
							onClick={() => setLang(lang === 'uk' ? 'en' : 'uk')}
							className="relative inline-flex h-8 w-[68px] shrink-0 cursor-pointer items-center rounded-full border border-stone-300 bg-stone-100 p-0.5 transition-colors hover:border-amber-500 dark:border-stone-600 dark:bg-[#23201d]"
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

						{/* Слайдер вибору теми ☀️ / 🌙 */}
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

					{/* Права частина: навігація + профіль */}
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
									onClick={(e) => handleNavClick(e, link.href)}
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

						{/* Кнопка профілю / входу */}
						{!loading &&
							(user ? (
								<div className="ml-1 flex items-center gap-1.5 border-l border-stone-200 pl-2 dark:border-stone-700">
									<Link
										href="/auth"
										onClick={(e) => handleNavClick(e, '/auth')}
										className={`flex items-center gap-2 rounded-full border border-amber-300/90 bg-amber-100/90 py-1 pr-3 pl-1.5 text-xs font-bold text-amber-950 shadow-xs transition hover:bg-amber-200/80 dark:border-amber-700/60 dark:bg-[#3a322b] dark:text-amber-100 dark:hover:bg-[#463c33] ${
											pathname === '/auth'
												? 'ring-2 ring-amber-500/50'
												: ''
										}`}
										title={user.email || ''}
									>
										<span
											className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold text-white shadow-xs ${
												avatarColor || 'bg-amber-700'
											}`}
										>
											{renderAvatarIcon(avatarIcon, initialLetter)}
										</span>
										<span className="max-w-[96px] truncate">{displayName}</span>
									</Link>

									<button
										type="button"
										onClick={async () => {
											await signOut();
											router.push('/');
										}}
										className="rounded-xl border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-600 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 dark:border-stone-700 dark:text-stone-300 dark:hover:border-red-800 dark:hover:bg-red-950/40 dark:hover:text-red-300"
									>
										{lang === 'en' ? 'Out' : 'Вийти'}
									</button>
								</div>
							) : (
								<Link
									href="/auth"
									onClick={(e) => handleNavClick(e, '/auth')}
									className={`ml-1 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
										pathname === '/auth'
											? 'border-amber-700 bg-amber-700 text-white'
											: 'border-amber-600/70 text-amber-900 hover:bg-amber-50 dark:border-amber-500/70 dark:text-amber-300 dark:hover:bg-[#38332e]'
									}`}
								>
									{lang === 'en' ? 'Sign In' : 'Увійти'}
								</Link>
							))}
					</div>
				</nav>
			</header>

			{/* Діалог попередження про незбережені зміни при виході з конструктора */}
			{pendingHref && (
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
					<div className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-5 shadow-xl dark:border-stone-700 dark:bg-[#2c2825]">
						<h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
							{lang === 'en' ? 'Save changes?' : 'Зберегти зміни?'}
						</h2>
						<p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-stone-300">
							{lang === 'en'
								? 'You have unsaved elements on your pysanka. Would you like to save your work before leaving?'
								: 'На писанці є незбережені елементи. Зберегти роботу перед переходом?'}
						</p>

						<div className="mt-4 flex flex-col gap-2">
							<button
								type="button"
								onClick={() => {
									setIsSaveOpen(true);
								}}
								className="w-full rounded-xl bg-amber-700 py-2 text-xs font-semibold text-white transition hover:bg-amber-800"
							>
								{lang === 'en' ? 'Yes, save' : 'Так, зберегти'}
							</button>
							<button
								type="button"
								onClick={() => {
									const target = pendingHref;
									setPendingHref(null);
									dispatch({ type: 'RESET' });
									navigateTo(target);
								}}
								className="w-full rounded-xl border border-stone-300 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-50 dark:border-stone-600 dark:text-stone-200 dark:hover:bg-stone-800"
							>
								{lang === 'en' ? "No, don't save" : 'Ні, не зберігати'}
							</button>
							<button
								type="button"
								onClick={() => setPendingHref(null)}
								className="w-full rounded-xl py-1.5 text-xs font-medium text-stone-500 transition hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200"
							>
								{lang === 'en' ? 'Cancel' : 'Скасувати'}
							</button>
						</div>
					</div>
				</div>
			)}

			<SaveModal
				isOpen={isSaveOpen}
				onClose={() => setIsSaveOpen(false)}
				onSuccess={() => {
					const target = pendingHref;
					setPendingHref(null);
					if (target) {
						navigateTo(target);
					}
				}}
			/>
		</>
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
