'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { usePysanka } from '@/context/PysankaContext';
import { SavedPysanka } from '@/types/pysanka';

interface SaveModalProps {
	isOpen: boolean;
	onClose: () => void;
}

function SaveModalForm({ onClose }: { onClose: () => void }) {
	const { state, dispatch } = usePysanka();
	const router = useRouter();

	const [title, setTitle] = useState(state.draftTitle);
	const [author, setAuthor] = useState(state.draftAuthor);
	const [existingItems, setExistingItems] = useState<SavedPysanka[]>([]);
	const [submitting, setSubmitting] = useState(false);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let isMounted = true;

		async function loadExisting() {
			const localRaw = localStorage.getItem('my_pysanky');
			const localItems: SavedPysanka[] = localRaw ? JSON.parse(localRaw) : [];

			try {
				const res = await fetch('/api/pysanky');
				const serverItems: SavedPysanka[] = res.ok ? await res.json() : [];
				if (!isMounted) return;

				const map = new Map<string, SavedPysanka>();
				[...localItems, ...serverItems].forEach((item) => map.set(item.id, item));
				setExistingItems(Array.from(map.values()));
			} catch {
				if (isMounted) {
					setExistingItems(localItems);
				}
			}
		}

		loadExisting();
		return () => {
			isMounted = false;
		};
	}, []);

	const normalizedTitle = title.trim().toLowerCase();
	const isDuplicateTitle =
		normalizedTitle.length > 0 &&
		existingItems.some(
			(item) =>
				item.id !== state.editingId && item.title.trim().toLowerCase() === normalizedTitle
		);

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		if (isDuplicateTitle) return;

		setSubmitting(true);
		setError(null);

		try {
			const isEditing = Boolean(state.editingId);
			const url = isEditing ? `/api/pysanky/${state.editingId}` : '/api/pysanky';
			const method = isEditing ? 'PUT' : 'POST';

			const response = await fetch(url, {
				method,
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					title: title.trim(),
					author: author.trim(),
					...state.config,
				}),
			});

			if (!response.ok) {
				const errData = await response.json();
				throw new Error(errData.error || 'Не вдалося зберегти писанку');
			}

			const savedItem: SavedPysanka = await response.json();

			const existingRaw = localStorage.getItem('my_pysanky');
			const existingList: SavedPysanka[] = existingRaw ? JSON.parse(existingRaw) : [];

			const updatedList = isEditing
				? [savedItem, ...existingList.filter((item) => item.id !== savedItem.id)]
				: [savedItem, ...existingList];

			localStorage.setItem('my_pysanky', JSON.stringify(updatedList));

			dispatch({ type: 'RESET' });
			onClose();
			router.push('/gallery');
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Сталася помилка при збереженні');
		} finally {
			setSubmitting(false);
		}
	}

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
			<div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
				<h2 className="text-lg font-bold text-stone-900">
					{state.editingId ? 'Зберегти зміни у писанці' : 'Зберегти писанку'}
				</h2>
				<p className="mt-1 text-xs text-stone-500">
					Вкажи унікальну назву та своє ім&apos;я для галереї.
				</p>

				<form onSubmit={handleSubmit} className="mt-4 space-y-4">
					<div>
						<label htmlFor="pysanka-title" className="block text-xs font-semibold text-stone-700">
							Назва писанки *
						</label>
						<input
							id="pysanka-title"
							type="text"
							required
							minLength={2}
							maxLength={40}
							value={title}
							onChange={(e) => setTitle(e.target.value)}
							placeholder="Наприклад: Гуцульська ружа"
							className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm text-stone-900 focus:outline-none ${
								isDuplicateTitle
									? 'border-red-400 focus:border-red-600'
									: 'border-stone-300 focus:border-amber-600'
							}`}
						/>
						{isDuplicateTitle && (
							<p className="mt-1 text-xs font-medium text-red-600">
								Писанка з такою назвою вже існує. Введи іншу назву.
							</p>
						)}
					</div>

					<div>
						<label htmlFor="pysanka-author" className="block text-xs font-semibold text-stone-700">
							Автор *
						</label>
						<input
							id="pysanka-author"
							type="text"
							required
							minLength={2}
							maxLength={30}
							value={author}
							onChange={(e) => setAuthor(e.target.value)}
							placeholder="Твоє ім'я"
							className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:border-amber-600 focus:outline-none"
						/>
					</div>

					{error && (
						<div className="rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
							{error}
						</div>
					)}

					<div className="flex gap-3 pt-2">
						<button
							type="button"
							onClick={onClose}
							disabled={submitting}
							className="w-1/3 rounded-xl border border-stone-300 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50"
						>
							Скасувати
						</button>
						<button
							type="submit"
							disabled={submitting || isDuplicateTitle}
							className="w-2/3 rounded-xl bg-amber-700 py-2.5 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
						>
							{submitting
								? 'Збереження...'
								: state.editingId
								? 'Оновити писанку'
								: 'Зберегти роботу'}
						</button>
					</div>
				</form>
			</div>
		</div>
	);
}

export function SaveModal({ isOpen, onClose }: SaveModalProps) {
	if (!isOpen) return null;
	return <SaveModalForm onClose={onClose} />;
}