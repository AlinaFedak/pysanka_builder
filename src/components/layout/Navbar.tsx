'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV_ITEMS = [
	{ href: '/', label: 'Головна' },
	{ href: '/create', label: 'Конструктор' },
	{ href: '/symbols', label: 'Символи' },
	{ href: '/gallery', label: 'Галерея' },
];

export function Navbar() {
	const pathname = usePathname();

	return (
		<header className="sticky top-0 z-40 border-b border-amber-200/80 bg-white/95 backdrop-blur">
			<nav className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
				<Link href="/" className="flex items-center gap-2 text-base font-bold text-stone-900">
					<span className="inline-block h-4 w-3 rounded-[50%_50%_50%_50%/60%_60%_40%_40%] bg-amber-700" />
					<span>Писанкар</span>
				</Link>

				<ul className="flex flex-wrap items-center gap-1.5 sm:gap-2">
					{NAV_ITEMS.map((item) => {
						const isActive = pathname === item.href;
						return (
							<li key={item.href}>
								<Link
									href={item.href}
									className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
										isActive
											? 'bg-amber-700 text-white shadow-sm'
											: 'text-stone-700 hover:bg-amber-50 hover:text-amber-950'
									}`}
								>
									{item.label}
								</Link>
							</li>
						);
					})}
				</ul>
			</nav>
		</header>
	);
}