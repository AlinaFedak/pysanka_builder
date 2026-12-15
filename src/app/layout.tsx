import type { Metadata, Viewport } from 'next';
import React, { Suspense } from 'react';
import './globals.css';
import { Footer, Navbar } from '@/components/layout/Navbar';
import { PysankaProvider } from '@/context/PysankaContext';
import { PreferencesProvider } from '@/context/PreferencesContext';
import { AuthProvider } from '@/context/AuthContext';

export const metadata: Metadata = {
	title: 'Писанкар - Інтерактивний конструктор писанок',
	description: 'Вебдодаток для створення, вивчення символіки та збереження писанок',
};

export const viewport: Viewport = {
	width: 'device-width',
	initialScale: 1,
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="uk" suppressHydrationWarning>
			<body className="flex min-h-screen flex-col bg-amber-50/20 text-stone-900 antialiased transition-colors dark:bg-stone-950 dark:text-stone-100">
				<PreferencesProvider>
					<AuthProvider>
						<PysankaProvider>
							<Suspense
								fallback={
									<div className="h-14 border-b border-amber-200/80 bg-white dark:border-stone-800 dark:bg-stone-900" />
								}
							>
								<Navbar />
							</Suspense>

							<div className="flex-1">{children}</div>

							<Footer />
						</PysankaProvider>
					</AuthProvider>
				</PreferencesProvider>
			</body>
		</html>
	);
}
