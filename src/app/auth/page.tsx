'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { usePreferences } from '@/context/PreferencesContext';

function localizeAuthError(raw: string, lang: 'uk' | 'en'): string {
	const lower = raw.toLowerCase();
	if (lower.includes('invalid login credentials')) {
		return lang === 'en' ? 'Invalid email or password.' : 'Невірний email або пароль.';
	}
	if (lower.includes('user already registered')) {
		return lang === 'en'
			? 'An account with this email already exists.'
			: 'Користувач із таким email уже зареєстрований.';
	}
	if (lower.includes('password should be at least')) {
		return lang === 'en'
			? 'Password must be at least 6 characters.'
			: 'Пароль має містити щонайменше 6 символів.';
	}
	if (lower.includes('email not confirmed')) {
		return lang === 'en'
			? 'Please confirm your email address.'
			: 'Підтвердьте електронну пошту.';
	}
	return raw;
}

export default function AuthPage() {
	const { user, displayName, loading, signIn, signUp, signOut } = useAuth();
	const { lang } = usePreferences();
	const router = useRouter();

	const [mode, setMode] = useState<'login' | 'register'>('login');
	const [fullName, setFullName] = useState('');
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [submitting, setSubmitting] = useState(false);
	const [error, setError] = useState<string | null>(null);

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		setSubmitting(true);
		setError(null);

		const res =
			mode === 'login'
				? await signIn(email, password)
				: await signUp(email, password, fullName);

		setSubmitting(false);

		if (res.error) {
			setError(localizeAuthError(res.error, lang));
			return;
		}

		router.push('/gallery');
	}

	if (loading) {
		return (
			<main className="mx-auto max-w-md px-4 py-14">
				<div className="rounded-3xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-[#24201d] dark:text-stone-400">
					{lang === 'en' ? 'Loading profile...' : 'Завантаження профілю...'}
				</div>
			</main>
		);
	}

	if (user) {
		const initial = (displayName || user.email || 'U').charAt(0).toUpperCase();

		return (
			<main className="mx-auto max-w-md px-4 py-12">
				<section className="rounded-3xl border border-amber-200/80 bg-white p-6 text-center shadow-sm sm:p-8 dark:border-stone-700 dark:bg-[#24201d]">
					<div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-700 text-2xl font-extrabold text-white">
						{initial}
					</div>

					<h1 className="mt-4 text-xl font-bold text-stone-900 dark:text-stone-100">
						{displayName}
					</h1>
					<p className="mt-1 text-xs text-stone-500 dark:text-stone-400">{user.email}</p>

					<div className="mt-6 flex flex-col gap-2.5">
						<Link
							href="/create"
							className="rounded-xl bg-amber-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-800"
						>
							{lang === 'en' ? 'Open Builder ➔' : 'Перейти до конструктора ➔'}
						</Link>
						<Link
							href="/gallery"
							className="rounded-xl border border-stone-300 px-5 py-2.5 text-sm font-semibold text-stone-700 transition hover:bg-stone-50 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
						>
							{lang === 'en' ? 'My Gallery' : 'Переглянути галерею'}
						</Link>
						<button
							type="button"
							onClick={async () => {
								await signOut();
								router.refresh();
							}}
							className="mt-2 rounded-xl px-4 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
						>
							{lang === 'en' ? 'Sign Out' : 'Вийти з акаунту'}
						</button>
					</div>
				</section>
			</main>
		);
	}

	return (
		<main className="mx-auto max-w-md px-4 py-10">
			<section className="rounded-3xl border border-amber-200/80 bg-white p-6 shadow-sm sm:p-8 dark:border-stone-700 dark:bg-[#24201d]">
				{/* Перемикач Вхід / Реєстрація */}
				<div className="flex rounded-2xl border border-amber-200/80 bg-amber-100/50 p-1 dark:border-stone-700 dark:bg-stone-800">
					<button
						type="button"
						onClick={() => {
							setMode('login');
							setError(null);
						}}
						className={`w-1/2 rounded-xl py-2 text-xs font-bold transition sm:text-sm ${
							mode === 'login'
								? 'bg-white text-stone-900 shadow-sm dark:bg-stone-700 dark:text-white'
								: 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-200'
						}`}
					>
						{lang === 'en' ? 'Sign In' : 'Вхід'}
					</button>
					<button
						type="button"
						onClick={() => {
							setMode('register');
							setError(null);
						}}
						className={`w-1/2 rounded-xl py-2 text-xs font-bold transition sm:text-sm ${
							mode === 'register'
								? 'bg-white text-stone-900 shadow-sm dark:bg-stone-700 dark:text-white'
								: 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-200'
						}`}
					>
						{lang === 'en' ? 'Sign Up' : 'Реєстрація'}
					</button>
				</div>

				<h1 className="mt-5 text-xl font-bold text-stone-900 dark:text-stone-100">
					{mode === 'login'
						? lang === 'en'
							? 'Welcome back'
							: 'Вхід до акаунту'
						: lang === 'en'
							? 'Create an account'
							: 'Створення акаунту'}
				</h1>
				<p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
					{mode === 'login'
						? lang === 'en'
							? 'Sign in to access your saved pysanky across devices.'
							: 'Увійдіть, щоб бачити свої збережені писанки з будь-якого пристрою.'
						: lang === 'en'
							? 'Register to save your designs to the cloud gallery.'
							: 'Зареєструйтесь, щоб зберігати свої роботи у хмарній галереї.'}
				</p>

				<form onSubmit={handleSubmit} className="mt-5 space-y-4">
					{mode === 'register' && (
						<div>
							<label
								htmlFor="auth-name"
								className="block text-xs font-semibold text-stone-700 dark:text-stone-300"
							>
								{lang === 'en' ? 'Your Name *' : 'Ваше ім’я або нікнейм *'}
							</label>
							<input
								id="auth-name"
								type="text"
								required
								minLength={2}
								maxLength={30}
								value={fullName}
								onChange={(e) => setFullName(e.target.value)}
								placeholder={lang === 'en' ? 'e.g. Olena' : 'Наприклад: Аліна'}
								className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-amber-600 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
							/>
						</div>
					)}

					<div>
						<label
							htmlFor="auth-email"
							className="block text-xs font-semibold text-stone-700 dark:text-stone-300"
						>
							Email *
						</label>
						<input
							id="auth-email"
							type="email"
							required
							value={email}
							onChange={(e) => setEmail(e.target.value)}
							placeholder="name@example.com"
							className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-amber-600 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
						/>
					</div>

					<div>
						<label
							htmlFor="auth-password"
							className="block text-xs font-semibold text-stone-700 dark:text-stone-300"
						>
							{lang === 'en' ? 'Password *' : 'Пароль *'}
						</label>
						<input
							id="auth-password"
							type="password"
							required
							minLength={6}
							value={password}
							onChange={(e) => setPassword(e.target.value)}
							placeholder={
								lang === 'en' ? 'At least 6 characters' : 'Мінімум 6 символів'
							}
							className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-amber-600 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
						/>
					</div>

					{error && (
						<div className="rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
							{error}
						</div>
					)}

					<button
						type="submit"
						disabled={submitting}
						className="w-full rounded-xl bg-amber-700 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-800 disabled:opacity-50"
					>
						{submitting
							? lang === 'en'
								? 'Please wait...'
								: 'Зачекайте...'
							: mode === 'login'
								? lang === 'en'
									? 'Sign In'
									: 'Увійти'
								: lang === 'en'
									? 'Create Account'
									: 'Зареєструватися'}
					</button>
				</form>
			</section>
		</main>
	);
}
