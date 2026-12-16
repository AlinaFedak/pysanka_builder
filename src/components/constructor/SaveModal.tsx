'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { usePysanka } from '@/context/PysankaContext';
import { usePreferences } from '@/context/PreferencesContext';
import { useAuth } from '@/context/AuthContext';
import { mapPysankaToRow, supabase } from '@/lib/supabase';
import { SavedPysanka } from '@/types/pysanka';

interface SaveModalProps {
	isOpen: boolean;
	onClose: () => void;
	onSuccess?: () => void;
}

function SaveModalForm({
	onClose,
	onSuccess,
}: {
	onClose: () => void;
	onSuccess?: () => void;
}) {
	const { state, dispatch } = usePysanka();
	const { lang } = usePreferences();
	const { user, displayName } = useAuth();
	const router = useRouter();

	const [title, setTitle] = useState(state.draftTitle);
	const [author, setAuthor] = useState(state.draftAuthor);
	const [authorEdited, setAuthorEdited] = useState(false);
	const [submitting, setSubmitting] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const effectiveAuthor = authorEdited ? author : author || displayName;

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		const cleanTitle = title.trim();
		const cleanAuthor = effectiveAuthor.trim();

		const existingRaw = localStorage.getItem('my_pysanky');
		const existingList: SavedPysanka[] = existingRaw ? JSON.parse(existingRaw) : [];

		const isDuplicateLocal = existingList.some(
			(item) =>
				item.id !== state.editingId &&
				item.title.trim().toLowerCase() === cleanTitle.toLowerCase()
		);

		if (isDuplicateLocal) {
			setError(
				lang === 'en'
					? 'A pysanka with this title already exists. Please choose another title.'
					: 'Писанка з такою назвою вже існує. Обери іншу назву.'
			);
			return;
		}

		setSubmitting(true);
		setError(null);

		try {
			if (supabase) {
				const { data: cloudMatches } = await supabase
					.from('pysanky')
					.select('id, title')
					.ilike('title', cleanTitle);

				const hasCloudDuplicate = (cloudMatches || []).some(
					(row) =>
						row.id !== state.editingId &&
						String(row.title).trim().toLowerCase() === cleanTitle.toLowerCase()
				);

				if (hasCloudDuplicate) {
					throw new Error(
						lang === 'en'
							? 'A pysanka with this title already exists in the gallery.'
							: 'Писанка з такою назвою вже існує в галереї. Обери іншу назву.'
					);
				}
			}

			const isEditing = Boolean(state.editingId);
			const url = isEditing ? `/api/pysanky/${state.editingId}` : '/api/pysanky';
			const method = isEditing ? 'PUT' : 'POST';

			const response = await fetch(url, {
				method,
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					title: cleanTitle,
					author: cleanAuthor,
					...state.config,
				}),
			});

			const rawText = await response.text();
			let parsedBody: Record<string, unknown> = {};
			if (rawText) {
				try {
					parsedBody = JSON.parse(rawText);
				} catch {
					// Ігноруємо не-JSON відповідь сервера
				}
			}

			if (!response.ok) {
				throw new Error(
					(typeof parsedBody.error === 'string' && parsedBody.error) ||
						(lang === 'en' ? 'Failed to save pysanka' : 'Не вдалося зберегти писанку')
				);
			}

			const baseItem = parsedBody as unknown as SavedPysanka;
			const savedItem: SavedPysanka = {
				...baseItem,
				userId: user?.id ?? null,
			};

			if (supabase && user) {
				const row = mapPysankaToRow(savedItem, user.id);
				const { error: dbError } = await supabase
					.from('pysanky')
					.upsert(row, { onConflict: 'id' });

				if (dbError) {
					throw new Error(dbError.message);
				}
			}

			const updatedList = isEditing
				? existingList.map((item) => (item.id === savedItem.id ? savedItem : item))
				: [savedItem, ...existingList];

			localStorage.setItem('my_pysanky', JSON.stringify(updatedList));

			dispatch({ type: 'RESET' });
			onClose();

			if (onSuccess) {
				onSuccess();
			} else {
				router.push('/gallery');
			}
		} catch (err) {
			setError(
				err instanceof Error
					? err.message
					: lang === 'en'
						? 'An error occurred while saving'
						: 'Сталася помилка при збереженні'
			);
		} finally {
			setSubmitting(false);
		}
	}

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
			<div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-xl dark:border-stone-700 dark:bg-stone-900">
				<h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">
					{state.editingId
						? lang === 'en'
							? 'Save Changes'
							: 'Зберегти зміни'
						: lang === 'en'
							? 'Save Pysanka'
							: 'Зберегти писанку'}
				</h2>
				<p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
					{lang === 'en'
						? 'Enter a title and your name to add your work to the gallery.'
						: 'Вкажіть унікальну назву та своє ім’я, щоб додати роботу до галереї.'}
				</p>

				{!user && (
					<div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/80 p-2.5 text-xs text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
						{lang === 'en' ? (
							<>
								Tip:{' '}
								<Link href="/auth" onClick={onClose} className="font-bold underline">
									Sign in
								</Link>{' '}
								to sync your pysanky across devices.
							</>
						) : (
							<>
								Порада:{' '}
								<Link href="/auth" onClick={onClose} className="font-bold underline">
									увійдіть в акаунт
								</Link>
								, щоб зберігати роботи у хмарі та бачити їх з усіх пристроїв.
							</>
						)}
					</div>
				)}

				<form onSubmit={handleSubmit} className="mt-4 space-y-4">
					<div>
						<label
							htmlFor="pysanka-title"
							className="block text-xs font-semibold text-stone-700 dark:text-stone-300"
						>
							{lang === 'en' ? 'Title *' : 'Назва писанки *'}
						</label>
						<input
							id="pysanka-title"
							type="text"
							required
							minLength={2}
							maxLength={40}
							value={title}
							onChange={(e) => setTitle(e.target.value)}
							placeholder={
								lang === 'en' ? 'e.g. Hutsul Star' : 'Наприклад: Гуцульська ружа'
							}
							className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-amber-600 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
						/>
					</div>

					<div>
						<label
							htmlFor="pysanka-author"
							className="block text-xs font-semibold text-stone-700 dark:text-stone-300"
						>
							{lang === 'en' ? 'Author *' : 'Автор *'}
						</label>
						<input
							id="pysanka-author"
							type="text"
							required
							minLength={2}
							maxLength={30}
							value={effectiveAuthor}
							onChange={(e) => {
								setAuthorEdited(true);
								setAuthor(e.target.value);
							}}
							placeholder={lang === 'en' ? 'Your name' : 'Ваше ім’я'}
							className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-amber-600 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
						/>
					</div>

					{error && (
						<div className="rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
							{error}
						</div>
					)}

					<div className="flex gap-3 pt-2">
						<button
							type="button"
							onClick={onClose}
							disabled={submitting}
							className="w-1/3 rounded-xl border border-stone-300 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
						>
							{lang === 'en' ? 'Cancel' : 'Скасувати'}
						</button>
						<button
							type="submit"
							disabled={submitting}
							className="w-2/3 rounded-xl bg-amber-700 py-2.5 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
						>
							{submitting
								? lang === 'en'
									? 'Saving...'
									: 'Збереження...'
								: lang === 'en'
									? 'Save Work'
									: 'Зберегти роботу'}
						</button>
					</div>
				</form>
			</div>
		</div>
	);
}

export function SaveModal({ isOpen, onClose, onSuccess }: SaveModalProps) {
	if (!isOpen) return null;
	return <SaveModalForm onClose={onClose} onSuccess={onSuccess} />;
}
