import { NextResponse } from 'next/server';
import { SavedPysanka } from '@/types/pysanka';

export const pysankyStore: SavedPysanka[] = [
	{
		id: 'demo-1',
		title: 'Подільська веснянка',
		author: 'Студентка',
		species: 'chicken',
		color: 'white',
		structure: 'quarters',
		divider: 'line',
		symmetry: 'all',
		mode: 'sketch',
		dyeStage: 'base',
		isWaxMelted: true,
		placedSymbols: [],
		createdAt: new Date().toISOString(),
	},
];

export async function GET() {
	return NextResponse.json(pysankyStore, { status: 200 });
}

export async function POST(request: Request) {
	try {
		const body = await request.json();

		if (!body.species || !body.structure) {
			return NextResponse.json(
				{ error: 'Не вказано вид яйця або структуру орнаменту' },
				{ status: 400 }
			);
		}

		const title = (body.title || '').trim();
		if (!title) {
			return NextResponse.json({ error: 'Вкажіть назву писанки' }, { status: 400 });
		}

		const isDuplicate = pysankyStore.some(
			(item) => item.title.trim().toLowerCase() === title.toLowerCase()
		);
		if (isDuplicate) {
			return NextResponse.json(
				{ error: 'Писанка з такою назвою вже існує. Оберіть іншу назву' },
				{ status: 409 }
			);
		}

		const newPysanka: SavedPysanka = {
			id: `pysanka-${Date.now()}`,
			title,
			author: (body.author || 'Анонім').trim(),
			species: body.species,
			color: body.species === 'quail' ? null : body.color || 'white',
			structure: body.structure,
			divider: body.structure === 'freestyle' ? null : body.divider || 'line',
			symmetry: body.structure === 'freestyle' ? 'none' : body.symmetry || 'none',
			mode: body.mode || 'sketch',
			dyeStage: body.dyeStage || 'base',
			isWaxMelted: body.isWaxMelted ?? true,
			placedSymbols: body.placedSymbols || [],
			createdAt: new Date().toISOString(),
		};

		pysankyStore.push(newPysanka);

		return NextResponse.json(newPysanka, { status: 201 });
	} catch {
		return NextResponse.json({ error: 'Некоректний JSON' }, { status: 400 });
	}
}