import { NextResponse } from 'next/server';
import { pysankyStore } from '../route';
import { SavedPysanka } from '@/types/pysanka';

export async function GET(
	_request: Request,
	{ params }: { params: Promise<{ id: string }> }
) {
	const { id } = await params;
	const found = pysankyStore.find((item) => item.id === id);

	if (!found) {
		return NextResponse.json({ error: 'Писанку не знайдено' }, { status: 404 });
	}

	return NextResponse.json(found, { status: 200 });
}

export async function PUT(
	request: Request,
	{ params }: { params: Promise<{ id: string }> }
) {
	try {
		const { id } = await params;
		const body = await request.json();

		const title = (body.title || '').trim();
		if (!title) {
			return NextResponse.json({ error: 'Вкажи назву писанки' }, { status: 400 });
		}

		const isDuplicate = pysankyStore.some(
			(item) => item.id !== id && item.title.trim().toLowerCase() === title.toLowerCase()
		);
		if (isDuplicate) {
			return NextResponse.json(
				{ error: 'Писанка з такою назвою вже існує. Обери іншу назву.' },
				{ status: 409 }
			);
		}

		const index = pysankyStore.findIndex((item) => item.id === id);
		const structure = body.structure || 'freestyle';

		const updatedPysanka: SavedPysanka = {
			id,
			title,
			author: (body.author || 'Анонім').trim(),
			species: body.species || 'chicken',
			color: body.species === 'quail' ? null : body.color || 'white',
			structure,
			divider: structure === 'freestyle' ? null : body.divider || 'line',
			symmetry: structure === 'freestyle' ? 'none' : body.symmetry || 'none',
			mode: body.mode || 'sketch',
			dyeStage: body.dyeStage || 'base',
			isWaxMelted: body.isWaxMelted ?? true,
			placedSymbols: body.placedSymbols || [],
			createdAt: index !== -1 ? pysankyStore[index].createdAt : new Date().toISOString(),
		};

		if (index !== -1) {
			pysankyStore[index] = updatedPysanka;
		} else {
			pysankyStore.push(updatedPysanka);
		}

		return NextResponse.json(updatedPysanka, { status: 200 });
	} catch {
		return NextResponse.json({ error: 'Некоректний JSON' }, { status: 400 });
	}
}

export async function PATCH(
	request: Request,
	{ params }: { params: Promise<{ id: string }> }
) {
	const { id } = await params;
	const index = pysankyStore.findIndex((item) => item.id === id);

	if (index === -1) {
		return NextResponse.json({ error: 'Писанку не знайдено' }, { status: 404 });
	}

	try {
		const body = await request.json();
		const newTitle = (body.title || '').trim();
		if (!newTitle) {
			return NextResponse.json({ error: 'Назва не може бути порожньою' }, { status: 400 });
		}

		pysankyStore[index] = {
			...pysankyStore[index],
			title: newTitle,
		};

		return NextResponse.json(pysankyStore[index], { status: 200 });
	} catch {
		return NextResponse.json({ error: 'Некоректний JSON' }, { status: 400 });
	}
}

export async function DELETE(
	_request: Request,
	{ params }: { params: Promise<{ id: string }> }
) {
	const { id } = await params;
	const index = pysankyStore.findIndex((item) => item.id === id);

	if (index === -1) {
		return NextResponse.json({ error: 'Писанку не знайдено' }, { status: 404 });
	}

	pysankyStore.splice(index, 1);
	return NextResponse.json({ message: `Писанку ${id} видалено` }, { status: 200 });
}
