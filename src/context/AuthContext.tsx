'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

interface AuthResult {
	error: string | null;
}

export interface ProfileUpdatePayload {
	fullName?: string;
	bio?: string;
	avatarIcon?: string;
	avatarColor?: string;
}

interface AuthContextValue {
	user: User | null;
	displayName: string;
	bio: string;
	avatarIcon: string;
	avatarColor: string;
	loading: boolean;
	signIn: (email: string, password: string) => Promise<AuthResult>;
	signUp: (email: string, password: string, fullName: string) => Promise<AuthResult>;
	updateProfile: (payload: ProfileUpdatePayload) => Promise<AuthResult>;
	updatePassword: (newPassword: string) => Promise<AuthResult>;
	deleteAccount: () => Promise<AuthResult>;
	signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
	const [user, setUser] = useState<User | null>(null);
	const [loading, setLoading] = useState<boolean>(Boolean(supabase));

	useEffect(() => {
		if (!supabase) return;

		supabase.auth.getSession().then(({ data }) => {
			setUser(data.session?.user ?? null);
			setLoading(false);
		});

		const {
			data: { subscription },
		} = supabase.auth.onAuthStateChange((_event, session) => {
			setUser(session?.user ?? null);
			setLoading(false);
		});

		return () => {
			subscription.unsubscribe();
		};
	}, []);

	const signIn = async (email: string, password: string): Promise<AuthResult> => {
		if (!supabase) {
			return { error: 'Supabase не налаштовано (.env.local)' };
		}
		const { error } = await supabase.auth.signInWithPassword({
			email: email.trim(),
			password,
		});
		return { error: error ? error.message : null };
	};

	const signUp = async (
		email: string,
		password: string,
		fullName: string
	): Promise<AuthResult> => {
		if (!supabase) {
			return { error: 'Supabase не налаштовано (.env.local)' };
		}
		const { error } = await supabase.auth.signUp({
			email: email.trim(),
			password,
			options: {
				data: {
					full_name: fullName.trim(),
					avatar_color: 'bg-amber-700',
				},
			},
		});
		return { error: error ? error.message : null };
	};

	const updateProfile = async (payload: ProfileUpdatePayload): Promise<AuthResult> => {
		if (!supabase || !user) {
			return { error: 'Користувача не авторизовано' };
		}

		const nextData: Record<string, string> = {
			...(user.user_metadata || {}),
		};

		if (payload.fullName !== undefined) {
			nextData.full_name = payload.fullName.trim();
		}
		if (payload.bio !== undefined) {
			nextData.bio = payload.bio.trim();
		}
		if (payload.avatarIcon !== undefined) {
			nextData.avatar_icon = payload.avatarIcon;
		}
		if (payload.avatarColor !== undefined) {
			nextData.avatar_color = payload.avatarColor;
		}

		const { data, error } = await supabase.auth.updateUser({
			data: nextData,
		});

		if (error) {
			return { error: error.message };
		}

		if (data.user) {
			setUser(data.user);
		}
		return { error: null };
	};

	const updatePassword = async (newPassword: string): Promise<AuthResult> => {
		if (!supabase || !user) {
			return { error: 'Користувача не авторизовано' };
		}
		const { error } = await supabase.auth.updateUser({
			password: newPassword,
		});
		return { error: error ? error.message : null };
	};

	const deleteAccount = async (): Promise<AuthResult> => {
		if (!supabase || !user) {
			return { error: 'Користувача не авторизовано' };
		}

		try {
			await supabase.from('pysanky').delete().eq('user_id', user.id);

			const localRaw = localStorage.getItem('my_pysanky');
			if (localRaw) {
				const parsed = JSON.parse(localRaw);
				if (Array.isArray(parsed)) {
					const filtered = parsed.filter(
						(item: { userId?: string | null }) => item.userId !== user.id
					);
					localStorage.setItem('my_pysanky', JSON.stringify(filtered));
				}
			}

			await supabase.auth.signOut();
			setUser(null);
			return { error: null };
		} catch (err) {
			return {
				error: err instanceof Error ? err.message : 'Не вдалося видалити акаунт',
			};
		}
	};

	const signOut = async () => {
		if (!supabase) return;
		await supabase.auth.signOut();
		setUser(null);
	};

	const rawMetaName = user?.user_metadata?.full_name;
	const displayName =
		typeof rawMetaName === 'string' && rawMetaName.trim()
			? rawMetaName.trim()
			: user?.email
				? user.email.split('@')[0]
				: '';

	const bio =
		typeof user?.user_metadata?.bio === 'string' ? user.user_metadata.bio.trim() : '';

	const avatarIcon =
		typeof user?.user_metadata?.avatar_icon === 'string'
			? user.user_metadata.avatar_icon
			: '';

	const avatarColor =
		typeof user?.user_metadata?.avatar_color === 'string' &&
		user.user_metadata.avatar_color
			? user.user_metadata.avatar_color
			: 'bg-amber-700';

	return (
		<AuthContext.Provider
			value={{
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
			}}
		>
			{children}
		</AuthContext.Provider>
	);
}

export function useAuth() {
	const context = useContext(AuthContext);
	if (!context) {
		throw new Error('useAuth має використовуватися всередині AuthProvider');
	}
	return context;
}
