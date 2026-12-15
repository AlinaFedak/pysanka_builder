import { NextResponse } from 'next/server';
import { pysankyStore } from '../route';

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
