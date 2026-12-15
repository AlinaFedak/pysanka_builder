import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { SavedPysanka } from '@/types/pysanka';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
	? createClient(supabaseUrl, supabaseAnonKey)
	: null;

export function mapRowToPysanka(row: Record<string, unknown>): SavedPysanka {
	const species = (row.species as SavedPysanka['species']) || 'chicken';
	const structure = (row.structure as SavedPysanka['structure']) || 'freestyle';

	return {
		id: String(row.id),
		userId: row.user_id ? String(row.user_id) : null,
		title: String(row.title || ''),
		author: String(row.author || ''),
		species,
		color: species === 'quail' ? null : ((row.color as SavedPysanka['color']) || 'white'),
		structure,
		divider:
			structure === 'freestyle'
				? null
				: ((row.divider as SavedPysanka['divider']) || 'line'),
		symmetry: (row.symmetry as SavedPysanka['symmetry']) || 'none',
		mode: (row.mode as SavedPysanka['mode']) || 'sketch',
		dyeStage: (row.dye_stage as SavedPysanka['dyeStage']) || 'base',
		isWaxMelted: Boolean(row.is_wax_melted),
		placedSymbols: Array.isArray(row.placed_symbols) ? row.placed_symbols : [],
		createdAt: row.created_at ? String(row.created_at) : new Date().toISOString(),
	};
}

export function mapPysankaToRow(pysanka: SavedPysanka, userId: string) {
	return {
		id: pysanka.id,
		user_id: userId,
		title: pysanka.title,
		author: pysanka.author,
		species: pysanka.species,
		color: pysanka.species === 'quail' ? null : pysanka.color || 'white',
		structure: pysanka.structure,
		divider: pysanka.structure === 'freestyle' ? null : pysanka.divider || 'line',
		symmetry: pysanka.symmetry || 'none',
		mode: pysanka.mode || 'sketch',
		dye_stage: pysanka.dyeStage || 'base',
		is_wax_melted: Boolean(pysanka.isWaxMelted),
		placed_symbols: pysanka.placedSymbols || [],
		created_at: pysanka.createdAt || new Date().toISOString(),
	};
}
