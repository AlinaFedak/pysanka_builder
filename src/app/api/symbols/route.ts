import { NextResponse } from 'next/server';
import symbolsData from '@/data/symbols.json';

export async function GET() {
	return NextResponse.json(symbolsData, { status: 200 });
}