'use client';

import React, { createContext, useContext, useReducer } from 'react';
import {
	EggSpecies,
	EggColor,
	GridStructure,
	DividerStyle,
	SymmetryMode,
	PysankaConfig,
	SavedPysanka,
	SymbolItem,
} from '@/types/pysanka';

export type ConstructorStep = 1 | 2 | 3;

interface PysankaState {
	step: ConstructorStep;
	config: PysankaConfig;
	selectedUid: string | null;
	editingId: string | null;
	draftTitle: string;
	draftAuthor: string;
}

type Action =
	| { type: 'SET_STEP'; payload: ConstructorStep }
	| { type: 'SET_SPECIES'; payload: EggSpecies }
	| { type: 'SET_COLOR'; payload: EggColor }
	| { type: 'SET_STRUCTURE'; payload: GridStructure }
	| { type: 'SET_DIVIDER'; payload: DividerStyle }
	| { type: 'SET_SYMMETRY'; payload: SymmetryMode }
	| { type: 'ADD_SYMBOL'; payload: SymbolItem }
	| { type: 'SELECT_SYMBOL'; payload: string | null }
	| { type: 'MOVE_SYMBOL'; payload: { dx: number; dy: number } }
	| { type: 'SET_SYMBOL_POSITION'; payload: { uid: string; x: number; y: number } }
	| { type: 'SET_SYMBOL_SYMMETRY'; payload: SymmetryMode }
	| { type: 'SCALE_SYMBOL'; payload: number }
	| { type: 'REMOVE_SELECTED' }
	| { type: 'LOAD_PYSANKA'; payload: { pysanka: SavedPysanka; mode: 'edit' | 'copy' } }
	| { type: 'RESET' };

const initialState: PysankaState = {
	step: 1,
	config: {
		species: 'chicken',
		color: 'white',
		structure: 'freestyle',
		divider: null,
		symmetry: 'none',
		placedSymbols: [],
	},
	selectedUid: null,
	editingId: null,
	draftTitle: '',
	draftAuthor: '',
};

function pysankaReducer(state: PysankaState, action: Action): PysankaState {
	switch (action.type) {
		case 'SET_STEP':
			return { ...state, step: action.payload };

		case 'SET_SPECIES':
			return {
				...state,
				config: {
					...state.config,
					species: action.payload,
					color: action.payload === 'quail' ? null : state.config.color || 'white',
				},
			};

		case 'SET_COLOR':
			return {
				...state,
				config: { ...state.config, color: action.payload },
			};

		case 'SET_STRUCTURE': {
			const isFreestyle = action.payload === 'freestyle';
			const nextSymmetry: SymmetryMode = isFreestyle
				? 'none'
				: state.config.symmetry === 'none'
					? 'all'
					: state.config.symmetry;

			return {
				...state,
				config: {
					...state.config,
					structure: action.payload,
					divider: isFreestyle ? null : state.config.divider || 'line',
					symmetry: nextSymmetry,
					placedSymbols: state.config.placedSymbols.map((item) => ({
						...item,
						symmetry: isFreestyle ? 'none' : item.symmetry || nextSymmetry,
					})),
				},
			};
		}

		case 'SET_DIVIDER':
			return {
				...state,
				config: { ...state.config, divider: action.payload },
			};

		case 'SET_SYMMETRY':
			return {
				...state,
				config: {
					...state.config,
					symmetry: action.payload,
					placedSymbols: state.config.placedSymbols.map((item) => ({
						...item,
						symmetry: action.payload,
					})),
				},
			};

		case 'ADD_SYMBOL': {
			const newUid = `sym-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
			const startX = state.config.symmetry !== 'none' ? 36 : 50;
			const startY = state.config.symmetry !== 'none' ? 38 : 50;

			const newPlaced = {
				uid: newUid,
				symbolId: action.payload.id,
				imageUrl: action.payload.imageUrl,
				name: action.payload.name,
				x: startX,
				y: startY,
				scale: 1,
				symmetry: state.config.symmetry,
			};
			return {
				...state,
				config: {
					...state.config,
					placedSymbols: [...state.config.placedSymbols, newPlaced],
				},
				selectedUid: newUid,
			};
		}

		case 'SELECT_SYMBOL':
			return { ...state, selectedUid: action.payload };

		case 'MOVE_SYMBOL': {
			if (!state.selectedUid) return state;
			return {
				...state,
				config: {
					...state.config,
					placedSymbols: state.config.placedSymbols.map((item) =>
						item.uid === state.selectedUid
							? {
									...item,
									x: Math.min(92, Math.max(8, item.x + action.payload.dx)),
									y: Math.min(92, Math.max(8, item.y + action.payload.dy)),
								}
							: item
					),
				},
			};
		}

		case 'SET_SYMBOL_POSITION':
			return {
				...state,
				config: {
					...state.config,
					placedSymbols: state.config.placedSymbols.map((item) =>
						item.uid === action.payload.uid
							? {
									...item,
									x: Math.min(92, Math.max(8, action.payload.x)),
									y: Math.min(92, Math.max(8, action.payload.y)),
								}
							: item
					),
				},
			};

		case 'SET_SYMBOL_SYMMETRY': {
			if (!state.selectedUid) return state;
			return {
				...state,
				config: {
					...state.config,
					placedSymbols: state.config.placedSymbols.map((item) =>
						item.uid === state.selectedUid
							? { ...item, symmetry: action.payload }
							: item
					),
				},
			};
		}

		case 'SCALE_SYMBOL': {
			if (!state.selectedUid) return state;
			return {
				...state,
				config: {
					...state.config,
					placedSymbols: state.config.placedSymbols.map((item) =>
						item.uid === state.selectedUid
							? {
									...item,
									scale: Math.min(2, Math.max(0.4, Number((item.scale + action.payload).toFixed(1)))),
								}
							: item
					),
				},
			};
		}

		case 'REMOVE_SELECTED': {
			if (!state.selectedUid) return state;
			return {
				...state,
				config: {
					...state.config,
					placedSymbols: state.config.placedSymbols.filter(
						(item) => item.uid !== state.selectedUid
					),
				},
				selectedUid: null,
			};
		}

		case 'LOAD_PYSANKA': {
			const { pysanka, mode } = action.payload;
			const clonedSymbols = pysanka.placedSymbols.map((sym, idx) => ({
				...sym,
				uid: mode === 'copy' ? `sym-${Date.now()}-${idx}` : sym.uid,
				symmetry: sym.symmetry || pysanka.symmetry || 'none',
			}));

			return {
				step: 3,
				config: {
					species: pysanka.species,
					color: pysanka.species === 'quail' ? null : pysanka.color || 'white',
					structure: pysanka.structure,
					divider: pysanka.structure === 'freestyle' ? null : pysanka.divider || 'line',
					symmetry: pysanka.symmetry || 'none',
					placedSymbols: clonedSymbols,
				},
				selectedUid: clonedSymbols[0]?.uid || null,
				editingId: mode === 'edit' ? pysanka.id : null,
				draftTitle: mode === 'copy' ? `${pysanka.title} (копія)` : pysanka.title,
				draftAuthor: pysanka.author,
			};
		}

		case 'RESET':
			return initialState;

		default:
			return state;
	}
}

const PysankaContext = createContext<{
	state: PysankaState;
	dispatch: React.Dispatch<Action>;
} | null>(null);

export function PysankaProvider({ children }: { children: React.ReactNode }) {
	const [state, dispatch] = useReducer(pysankaReducer, initialState);
	return (
		<PysankaContext.Provider value={{ state, dispatch }}>
			{children}
		</PysankaContext.Provider>
	);
}

export function usePysanka() {
	const context = useContext(PysankaContext);
	if (!context) {
		throw new Error('usePysanka має використовуватися всередині PysankaProvider');
	}
	return context;
}