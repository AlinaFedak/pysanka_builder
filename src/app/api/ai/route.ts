import { NextResponse } from 'next/server';
import symbolsData from '@/data/symbols.json';
import { PysankaConfig, SavedPysanka, SymbolItem } from '@/types/pysanka';

async function callGeminiJson<T>(prompt: string): Promise<T> {
	const apiKey = process.env.GEMINI_API_KEY?.trim().replace(/^["']|["']$/g, '');
	if (!apiKey) {
		throw new Error('MISSING_API_KEY');
	}

	const models = [
		'gemini-3.5-flash-lite',
		'gemini-2.5-flash-lite',
		'gemini-2.5-flash',
		'gemini-2.0-flash',
	];

	let lastError = 'Gemini API request failed';

	for (const model of models) {
		const response = await fetch(
			`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
			{
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					contents: [{ parts: [{ text: prompt }] }],
					generationConfig: {
						temperature: 0.75,
					},
				}),
			}
		);

		if (response.ok) {
			const data = await response.json();
			const rawText: string | undefined =
				data?.candidates?.[0]?.content?.parts?.[0]?.text;

			if (!rawText) {
				throw new Error('Empty response from Gemini');
			}

			const jsonMatch = rawText.match(/\{[\s\S]*\}/);
			const cleaned = (jsonMatch ? jsonMatch[0] : rawText).trim();
			return JSON.parse(cleaned) as T;
		}

		const errText = await response.text();
		lastError = `Gemini API error (${response.status}): ${errText}`;

		// При перевантаженні (503), ліміті (429) або відсутності моделі (404) пробуємо наступну модель
		if (response.status === 503 || response.status === 429 || response.status === 404) {
			await new Promise((resolve) => setTimeout(resolve, 350));
			continue;
		}

		break;
	}

	throw new Error(lastError);
}

function buildFallbackDecoding(
	pysanka: SavedPysanka,
	symbols: SymbolItem[],
	lang: 'uk' | 'en'
) {
	const uniqueIds = Array.from(
		new Set((pysanka.placedSymbols || []).map((s) => s.symbolId))
	);
	const matchedMeta = uniqueIds
		.map((id) => symbols.find((s) => s.id === id))
		.filter((item): item is SymbolItem => Boolean(item));

	if (lang === 'en') {
		const names = matchedMeta.map((m) => m.nameEn || m.name).join(', ');
		const meanings = matchedMeta
			.map((m) => `${m.nameEn || m.name} (${m.regionEn || m.region}): ${m.meaningEn || m.meaning}`)
			.join(' ');

		return {
			headline: names
				? `Protective talisman uniting ${names}`
				: 'Harmonious traditional pysanka of spring renewal',
			meaning: matchedMeta.length
				? `This composition brings together sacred motifs of Ukrainian ornament: ${meanings}\n\nThe ${pysanka.structure} division establishes rhythmic balance across the shell, turning the pysanka into a cohesive visual blessing.`
				: `The ${pysanka.structure} geometry and warm shell palette reflect cosmic order, light, and seasonal renewal in traditional Ukrainian pysankarstvo.`,
			wish: 'May this pysanka bring warmth, protection, and bright harmony to your home!',
		};
	}

	const names = matchedMeta.map((m) => m.name).join(', ');
	const meanings = matchedMeta
		.map((m) => `${m.name} (${m.region}): ${m.meaning}`)
		.join(' ');

	return {
		headline: names
			? `Оберіг, що поєднує символи: ${names}`
			: 'Традиційна писанка гармонії та весняного оновлення',
		meaning: matchedMeta.length
			? `У цій композиції переплелися давні знаки української орнаментики: ${meanings}\n\nПоділ поверхні на сектори створює ритмічну рівновагу, підсилюючи захисну й побажальну силу кожного елемента.`
			: `Чітка геометрія поділу та гармонійна барва шкаралупи втілюють лад Всесвіту, світло та пробудження природи у традиційному писанкарстві.`,
		wish: 'Нехай ця писанка оберігає оселю, дарує світлу радість, здоров’я та злагоду!',
	};
}

export async function POST(request: Request) {
	try {
		const body = await request.json();
		const action = body?.action as string;
		const lang = body?.lang === 'en' ? 'en' : 'uk';
		const symbols = symbolsData as SymbolItem[];

		// 1. Розшифрування готової писанки в галереї
		if (action === 'decode_pysanka') {
			const pysanka = body?.pysanka as SavedPysanka | undefined;
			if (!pysanka) {
				return NextResponse.json({ error: 'Missing pysanka data' }, { status: 400 });
			}

			const usedSymbolsDesc = (pysanka.placedSymbols || [])
				.map((placed) => {
					const meta = symbols.find((s) => s.id === placed.symbolId);
					return `- ${placed.name} (колір: ${placed.color || 'red'}, симетрія: ${placed.symmetry || pysanka.symmetry}): ${meta?.meaning || ''}`;
				})
				.join('\n');

			const decodePrompt = `Ти — український етнограф і знавець символіки писанок.
Розшифруй значення цієї писанки для користувача (мова відповіді: ${lang === 'en' ? 'англійська' : 'українська'}):
- Назва: "${pysanka.title}"
- Основа яйця: ${pysanka.species}, колір шкаралупи: ${pysanka.color || 'natural speckled'}
- Структура поділу: ${pysanka.structure}, лінія: ${pysanka.divider || 'none'}
- Етап фарбування тла: ${pysanka.dyeStage || 'base'}
- Розміщені символи:
${usedSymbolsDesc || '- Вільна композиція без окремих штампів'}

Поверни суворий JSON:
{
  "headline": "Короткий поетичний заголовок-характеристика оберегу (1 речення)",
  "meaning": "Детальне, тепле пояснення символіки поєднання знаків, кольорів та структури (2 невеликі абзаци, розділені \\n\\n)",
  "wish": "Коротке щире побажання-привітання, яке можна надіслати людині разом із цією писанкою (1-2 речення)"
}`;

			try {
				const decoded = await callGeminiJson<{
					headline: string;
					meaning: string;
					wish: string;
				}>(decodePrompt);

				return NextResponse.json(decoded);
			} catch {
				return NextResponse.json(buildFallbackDecoding(pysanka, symbols, lang));
			}
		}

		// 2. Підказка назви при збереженні писанки
		if (action === 'suggest_title') {
			const config = body?.config as PysankaConfig | undefined;
			if (!config) {
				return NextResponse.json({ error: 'Missing config' }, { status: 400 });
			}

			const symbolNames = (config.placedSymbols || [])
				.map((s) => `${s.name} (${s.color || 'red'})`)
				.join(', ');

			const titlePrompt = `Придумай одну коротку, красиву й автентичну назву (2-3 слова) для української писанки.
Мова: ${lang === 'en' ? 'англійська' : 'українська'}.
Параметри: яйце ${config.species}, поділ ${config.structure}, символи: ${symbolNames || 'традиційний орнамент'}.
Поверни суворий JSON без лапок усередині назви: { "title": "Назва писанки" }`;

			try {
				const suggested = await callGeminiJson<{ title: string }>(titlePrompt);
				return NextResponse.json({
					title: String(suggested?.title || '').replace(/[«»"]/g, '').trim(),
				});
			} catch {
				const firstSym = symbols.find((s) => s.id === config.placedSymbols?.[0]?.symbolId);
				const fallbackTitle =
					lang === 'en'
						? firstSym
							? `${firstSym.nameEn || firstSym.name} Talisman`
							: 'Spring Harmony'
						: firstSym
							? `Оберіг «${firstSym.name}»`
							: 'Весняна гармонія';
				return NextResponse.json({ title: fallbackTitle });
			}
		}

		return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
	} catch (err) {
		const message = err instanceof Error ? err.message : 'AI request failed';
		return NextResponse.json({ error: message }, { status: 500 });
	}
}
