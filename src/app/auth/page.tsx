'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { usePreferences } from '@/context/PreferencesContext';
import { supabase } from '@/lib/supabase';

const AVATAR_ICONS = ['', '🥚', '🌻', '🌾', '☀️', '🕊️', '🎨', '✨', '🌿'];

const AVATAR_COLORS = [
	{ value: 'bg-amber-700', labelUk: 'Бурштин', labelEn: 'Amber' },
	{ value: 'bg-red-700', labelUk: 'Вишня', labelEn: 'Cherry' },
	{ value: 'bg-emerald-700', labelUk: 'Смарагд', labelEn: 'Emerald' },
	{ value: 'bg-indigo-700', labelUk: 'Барвінок', labelEn: 'Indigo' },
	{ value: 'bg-stone-800', labelUk: 'Графіт', labelEn: 'Graphite' },
];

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
	const {
		user,
		displayName,
		bio,
		avatarIcon,
		avatarColor,
		loading,
		signIn,
		signUp,
		updateProfile,
		updatePassword,
		deleteAccount,
		signOut,
	} = useAuth();
	const { lang } = usePreferences();
	const router = useRouter();

	// Стани для форми входу / реєстрації
	const [mode, setMode] = useState<'login' | 'register'>('login');
	const [fullName, setFullName] = useState('');
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [submitting, setSubmitting] = useState(false);
	const [error, setError] = useState<string | null>(null);

	// Стани для редагування профілю
	const [isEditingProfile, setIsEditingProfile] = useState(false);
	const [editName, setEditName] = useState('');
	const [editBio, setEditBio] = useState('');
	const [editIcon, setEditIcon] = useState('');
	const [editColor, setEditColor] = useState('bg-amber-700');
	const [savingProfile, setSavingProfile] = useState(false);
	const [profileMessage, setProfileMessage] = useState<string | null>(null);

	// Зміна пароля
	const [isChangingPassword, setIsChangingPassword] = useState(false);
	const [newPassword, setNewPassword] = useState('');
	const [passwordMsg, setPasswordMsg] = useState<string | null>(null);

	// Статистика користувача
	const [stats, setStats] = useState<{ worksCount: number; symbolsCount: number }>({
		worksCount: 0,
		symbolsCount: 0,
	});

	// Підтвердження видалення акаунту
	const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
	const [deleteConfirmText, setDeleteConfirmText] = useState('');
	const [deletingAccount, setDeletingAccount] = useState(false);

	useEffect(() => {
		if (!user || !supabase) return;
		supabase
			.from('pysanky')
			.select('id, placed_symbols')
			.eq('user_id', user.id)
			.then(({ data }) => {
				if (Array.isArray(data)) {
					const totalSymbols = data.reduce(
						(acc, row) =>
							acc + (Array.isArray(row.placed_symbols) ? row.placed_symbols.length : 0),
						0
					);
					setStats({ worksCount: data.length, symbolsCount: totalSymbols });
				}
			});
	}, [user]);

	const startEditProfile = () => {
		setEditName(displayName);
		setEditBio(bio);
		setEditIcon(avatarIcon);
		setEditColor(avatarColor);
		setProfileMessage(null);
		setIsEditingProfile(true);
	};

	const handleSaveProfile = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!editName.trim()) return;
		setSavingProfile(true);
		setProfileMessage(null);

		const res = await updateProfile({
			fullName: editName,
			bio: editBio,
			avatarIcon: editIcon,
			avatarColor: editColor,
		});

		setSavingProfile(false);
		if (res.error) {
			setProfileMessage(localizeAuthError(res.error, lang));
			return;
		}

		setIsEditingProfile(false);
		setProfileMessage(lang === 'en' ? 'Profile updated!' : 'Профіль оновлено!');
	};

	const handlePasswordChange = async (e: React.FormEvent) => {
		e.preventDefault();
		if (newPassword.length < 6) return;
		setPasswordMsg(null);
		const res = await updatePassword(newPassword);
		if (res.error) {
			setPasswordMsg(localizeAuthError(res.error, lang));
			return;
		}
		setNewPassword('');
		setIsChangingPassword(false);
		setPasswordMsg(lang === 'en' ? 'Password updated!' : 'Пароль успішно змінено!');
	};

	const handleDeleteAccount = async () => {
		setDeletingAccount(true);
		const res = await deleteAccount();
		setDeletingAccount(false);

		if (res.error) {
			setProfileMessage(res.error);
			setIsDeleteModalOpen(false);
			return;
		}

		setIsDeleteModalOpen(false);
		router.push('/');
	};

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
		const requiredWord = lang === 'en' ? 'DELETE' : 'ВИДАЛИТИ';

		return (
			<main className="mx-auto max-w-lg px-4 py-10">
				<section className="rounded-3xl border border-amber-200/80 bg-white p-6 shadow-sm sm:p-8 dark:border-stone-700 dark:bg-[#24201d]">
					<div className="flex flex-col items-center text-center">
						<div
							className={`flex h-20 w-20 items-center justify-center rounded-full ${avatarColor} text-3xl font-extrabold text-white shadow-md`}
						>
							{avatarIcon || initial}
						</div>

						<h1 className="mt-4 text-2xl font-bold text-stone-900 dark:text-stone-100">
							{displayName}
						</h1>
						<p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
							{user.email}
						</p>
						{bio && (
							<p className="mt-2 max-w-sm text-sm text-stone-600 dark:text-stone-300">
								{bio}
							</p>
						)}
					</div>

					{/* Статистика майстра */}
					<div className="mt-6 grid grid-cols-2 gap-3 rounded-2xl border border-amber-200/70 bg-amber-50/50 p-3.5 text-center dark:border-stone-700 dark:bg-stone-800/60">
						<div>
							<div className="text-xl font-extrabold text-amber-800 dark:text-amber-300">
								{stats.worksCount}
							</div>
							<div className="text-xs font-medium text-stone-600 dark:text-stone-400">
								{lang === 'en' ? 'Saved Pysanky' : 'Збережених писанок'}
							</div>
						</div>
						<div>
							<div className="text-xl font-extrabold text-amber-800 dark:text-amber-300">
								{stats.symbolsCount}
							</div>
							<div className="text-xs font-medium text-stone-600 dark:text-stone-400">
								{lang === 'en' ? 'Symbols Placed' : 'Використано символів'}
							</div>
						</div>
					</div>

					{profileMessage && (
						<div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-center text-xs font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300">
							{profileMessage}
						</div>
					)}

					{passwordMsg && (
						<div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-center text-xs font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300">
							{passwordMsg}
						</div>
					)}

					{/* Форма редагування профілю */}
					{isEditingProfile ? (
						<form
							onSubmit={handleSaveProfile}
							className="mt-5 space-y-4 rounded-2xl border border-stone-200 bg-stone-50/70 p-4 dark:border-stone-700 dark:bg-stone-800/60"
						>
							<h2 className="text-sm font-bold text-stone-900 dark:text-stone-100">
								{lang === 'en' ? 'Edit Profile' : 'Редагування профілю'}
							</h2>

							<div>
								<label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
									{lang === 'en' ? 'Display Name *' : 'Ім’я або нікнейм *'}
								</label>
								<input
									type="text"
									required
									minLength={2}
									maxLength={30}
									value={editName}
									onChange={(e) => setEditName(e.target.value)}
									className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-amber-600 focus:outline-none dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100"
								/>
							</div>

							<div>
								<label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
									{lang === 'en'
										? 'About / Favorite Region'
										: 'Про себе / улюблений регіон'}
								</label>
								<input
									type="text"
									maxLength={80}
									value={editBio}
									onChange={(e) => setEditBio(e.target.value)}
									placeholder={
										lang === 'en'
											? 'e.g. Lviv • Hutsul ornaments'
											: 'Наприклад: Львів • Люблю гуцульські орнаменти'
									}
									className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-amber-600 focus:outline-none dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100"
								/>
							</div>

							<div>
								<span className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
									{lang === 'en' ? 'Profile Icon:' : 'Іконка профілю:'}
								</span>
								<div className="mt-1.5 flex flex-wrap gap-1.5">
									{AVATAR_ICONS.map((icon) => {
										const active = editIcon === icon;
										return (
											<button
												key={icon || 'letter'}
												type="button"
												onClick={() => setEditIcon(icon)}
												className={`flex h-9 w-9 items-center justify-center rounded-xl border text-base transition ${
													active
														? 'border-amber-600 bg-amber-100 ring-2 ring-amber-500/40 dark:bg-amber-900/50'
														: 'border-stone-200 bg-white hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-900'
												}`}
											>
												{icon || initial}
											</button>
										);
									})}
								</div>
							</div>

							<div>
								<span className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
									{lang === 'en' ? 'Badge Color:' : 'Колір значка:'}
								</span>
								<div className="mt-1.5 flex flex-wrap gap-2">
									{AVATAR_COLORS.map((col) => {
										const active = editColor === col.value;
										return (
											<button
												key={col.value}
												type="button"
												onClick={() => setEditColor(col.value)}
												className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-medium transition ${
													active
														? 'border-amber-600 bg-white ring-2 ring-amber-500/40 dark:bg-stone-900 dark:text-white'
														: 'border-stone-200 bg-white/80 text-stone-700 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300'
												}`}
											>
												<span className={`h-3.5 w-3.5 rounded-full ${col.value}`} />
												<span>{lang === 'en' ? col.labelEn : col.labelUk}</span>
											</button>
										);
									})}
								</div>
							</div>

							<div className="flex gap-2 pt-1">
								<button
									type="button"
									onClick={() => setIsEditingProfile(false)}
									className="w-1/3 rounded-xl border border-stone-300 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-stone-600 dark:text-stone-300"
								>
									{lang === 'en' ? 'Cancel' : 'Скасувати'}
								</button>
								<button
									type="submit"
									disabled={savingProfile}
									className="w-2/3 rounded-xl bg-amber-700 py-2 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
								>
									{savingProfile
										? lang === 'en'
											? 'Saving...'
											: 'Збереження...'
										: lang === 'en'
											? 'Save Profile'
											: 'Зберегти зміни'}
								</button>
							</div>
						</form>
					) : (
						<div className="mt-5 flex flex-col gap-2.5">
							<button
								type="button"
								onClick={startEditProfile}
								className="rounded-xl border border-amber-300 bg-amber-50/80 px-5 py-2.5 text-sm font-semibold text-amber-950 transition hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200"
							>
								{lang === 'en'
									? '✎ Edit Profile & Icon'
									: '✎ Редагувати профіль та іконку'}
							</button>

							<Link
								href="/create"
								className="rounded-xl bg-amber-700 px-5 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-amber-800"
							>
								{lang === 'en' ? 'Open Builder ➔' : 'Перейти до конструктора ➔'}
							</Link>

							<Link
								href="/gallery"
								className="rounded-xl border border-stone-300 px-5 py-2.5 text-center text-sm font-semibold text-stone-700 transition hover:bg-stone-50 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
							>
								{lang === 'en' ? 'My Gallery' : 'Переглянути галерею'}
							</Link>
						</div>
					)}

					{/* Зміна пароля */}
					<div className="mt-5 border-t border-stone-200 pt-4 dark:border-stone-800">
						{!isChangingPassword ? (
							<button
								type="button"
								onClick={() => setIsChangingPassword(true)}
								className="w-full rounded-xl px-4 py-2 text-xs font-semibold text-stone-600 transition hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800"
							>
								{lang === 'en' ? '🔑 Change Password' : '🔑 Змінити пароль'}
							</button>
						) : (
							<form onSubmit={handlePasswordChange} className="space-y-2.5">
								<label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
									{lang === 'en'
										? 'New Password (min 6 chars)'
										: 'Новий пароль (мінімум 6 символів)'}
								</label>
								<div className="flex gap-2">
									<input
										type="password"
										required
										minLength={6}
										value={newPassword}
										onChange={(e) => setNewPassword(e.target.value)}
										placeholder="••••••"
										className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
									/>
									<button
										type="submit"
										className="shrink-0 rounded-xl bg-stone-800 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-700"
									>
										{lang === 'en' ? 'Update' : 'Оновити'}
									</button>
									<button
										type="button"
										onClick={() => setIsChangingPassword(false)}
										className="shrink-0 rounded-xl border border-stone-300 px-3 py-2 text-xs text-stone-600 dark:border-stone-700 dark:text-stone-300"
									>
										✕
									</button>
								</div>
							</form>
						)}

						<div className="mt-2 flex items-center justify-between gap-2">
							<button
								type="button"
								onClick={async () => {
									await signOut();
									router.refresh();
								}}
								className="rounded-xl px-3 py-2 text-xs font-semibold text-stone-600 transition hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800"
							>
								{lang === 'en' ? 'Sign Out' : 'Вийти з акаунту'}
							</button>

							<button
								type="button"
								onClick={() => {
									setDeleteConfirmText('');
									setIsDeleteModalOpen(true);
								}}
								className="rounded-xl px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
							>
								{lang === 'en' ? 'Delete Account' : 'Видалити акаунт'}
							</button>
						</div>
					</div>
				</section>

				{/* Модалка подвійного підтвердження видалення акаунту */}
				{isDeleteModalOpen && (
					<div
						onClick={() => setIsDeleteModalOpen(false)}
						className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
					>
						<div
							onClick={(e) => e.stopPropagation()}
							className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 shadow-2xl dark:border-red-900/70 dark:bg-stone-900"
						>
							<h2 className="text-lg font-bold text-red-700 dark:text-red-400">
								{lang === 'en'
									? 'Permanent Account Deletion'
									: 'Остаточне видалення акаунту'}
							</h2>
							<p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
								{lang === 'en' ? (
									<>
										All your saved cloud pysanky and profile settings will be
										permanently removed. To confirm, type{' '}
										<strong>{requiredWord}</strong> below:
									</>
								) : (
									<>
										Усі ваші збережені хмарні писанки та дані профілю буде
										безповоротно видалено. Для підтвердження введіть слово{' '}
										<strong>{requiredWord}</strong> нижче:
									</>
								)}
							</p>

							<input
								type="text"
								value={deleteConfirmText}
								onChange={(e) => setDeleteConfirmText(e.target.value)}
								placeholder={requiredWord}
								className="mt-3 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-semibold text-stone-900 focus:border-red-600 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
							/>

							<div className="mt-5 flex justify-end gap-2.5">
								<button
									type="button"
									onClick={() => setIsDeleteModalOpen(false)}
									className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300"
								>
									{lang === 'en' ? 'Cancel' : 'Скасувати'}
								</button>
								<button
									type="button"
									disabled={
										deletingAccount ||
										deleteConfirmText.trim().toUpperCase() !== requiredWord
									}
									onClick={handleDeleteAccount}
									className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
								>
									{deletingAccount
										? lang === 'en'
											? 'Deleting...'
											: 'Видалення...'
										: lang === 'en'
											? 'Delete Forever'
											: 'Видалити назавжди'}
								</button>
							</div>
						</div>
					</div>
				)}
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
								placeholder={lang === 'en' ? 'e.g. Olena' : 'Наприклад: Олена'}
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
