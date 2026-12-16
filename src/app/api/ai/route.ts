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
						temperature: 0.6,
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
			.map((m) => `${m.nameEn || m.name} (${m.regionEn || m.region}) — ${m.meaningEn || m.meaning}`)
			.join(' ');

		return {
			headline: names ? `Pysanka with ${names}` : 'Traditional spring pysanka',
			meaning: matchedMeta.length
				? `Main symbols in this design: ${meanings} The ${pysanka.structure} layout keeps the pattern balanced and clear.`
				: `The ${pysanka.structure} layout and shell colors reflect harmony, order, and spring renewal.`,
			wish: 'Wishing you peace, good health, and warmth in your home!',
		};
	}

	const names = matchedMeta.map((m) => m.name).join(', ');
	const meanings = matchedMeta
		.map((m) => `${m.name} (${m.region}) — ${m.meaning}`)
		.join(' ');

	return {
		headline: names ? `Писанка зі знаками: ${names}` : 'Традиційна весняна писанка',
		meaning: matchedMeta.length
			? `Основні символи тут: ${meanings} Поділ яйця на частини робить орнамент симетричним і врівноваженим.`
			: `Чіткий поділ яйця та поєднання кольорів символізують порядок, світло й весняне оновлення.`,
		wish: 'Нехай ця писанка принесе у ваш дім здоров’я, тепло та злагоду!',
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

			const decodePrompt = `Ти — знавець українських писанок, який пояснює їх значення простою, сучасною і зрозумілою мовою.
Коротко розшифруй цю писанку для користувача (мова відповіді: ${lang === 'en' ? 'англійська' : 'українська'}):
- Назва: "${pysanka.title}"
- Основа яйця: ${pysanka.species}, колір шкаралупи: ${pysanka.color || 'natural speckled'}
- Структура поділу: ${pysanka.structure}, лінія: ${pysanka.divider || 'none'}
- Етап фарбування тла: ${pysanka.dyeStage || 'base'}
- Розміщені символи:
${usedSymbolsDesc || '- Вільна композиція без окремих штампів'}

Правила стилю:
- Пиши просто, природно й по суті — без зайвого пафосу, складних метафор і занадто художніх описів.
- Текст має бути лаконічним і легким для швидкого читання.

Поверни суворий JSON:
{
	"headline": "Коротка й зрозуміла суть писанки (до 6–8 слів, без пишномовності)",
	"meaning": "Стисле пояснення, що означають обрані символи, кольори та поділ яйця (1 короткий абзац на 2–3 речення)",
	"wish": "Коротке, просте й тепле побажання для людини, якій дарують цю писанку (1 речення)"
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
