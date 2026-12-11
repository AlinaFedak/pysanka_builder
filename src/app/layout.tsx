import type { Metadata, Viewport } from 'next';
import React, { Suspense } from 'react';
import './globals.css';
import { Navbar } from '@/components/layout/Navbar';
import { PysankaProvider } from '@/context/PysankaContext';

export const metadata: Metadata = {
	title: 'Писанкар: Інтерактивний конструктор писанок',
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
		<html lang="uk">
			<body className="flex min-h-screen flex-col bg-amber-50/20 text-stone-900 antialiased">
				<PysankaProvider>
					<Suspense fallback={<div className="h-14 border-b border-amber-200/80 bg-white" />}>
						<Navbar />
					</Suspense>

					<div className="flex-1">{children}</div>

					<footer className="border-t border-stone-200 bg-white py-4 text-center text-xs text-stone-500">
						Проєкт «Писанкар»
					</footer>
				</PysankaProvider>
			</body>
		</html>
	);
}