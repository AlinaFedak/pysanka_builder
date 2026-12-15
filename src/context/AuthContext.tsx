'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

interface AuthResult {
	error: string | null;
}

interface AuthContextValue {
	user: User | null;
	displayName: string;
	loading: boolean;
	signIn: (email: string, password: string) => Promise<AuthResult>;
	signUp: (email: string, password: string, fullName: string) => Promise<AuthResult>;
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
				},
			},
		});
		return { error: error ? error.message : null };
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

	return (
		<AuthContext.Provider value={{ user, displayName, loading, signIn, signUp, signOut }}>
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
