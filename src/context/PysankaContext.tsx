'use client';

import React, { createContext, useContext, useReducer } from 'react';
import {
	EggSpecies,
	EggColor,
	GridStructure,
	DividerStyle,
	SymmetryMode,
	EditorMode,
	SymbolColor,
	DyeStage,
	PysankaConfig,
	SavedPysanka,
	SymbolItem,
} from '@/types/pysanka';
import { getStageIndex, getWaxSymbolColor } from '@/utils/colors';

export type ConstructorStep = 1 | 2 | 3;

interface PysankaState {
	step: ConstructorStep;
	maxUnlockedStep: ConstructorStep;
	config: PysankaConfig;
	dyeHistory: DyeStage[];
	selectedUid: string | null;
	editingId: string | null;
	draftTitle: string;
	draftAuthor: string;
}

type Action =
	| { type: 'SET_STEP'; payload: ConstructorStep }
	| { type: 'UNLOCK_AND_GO_STEP'; payload: ConstructorStep }
	| { type: 'SET_MODE'; payload: EditorMode }
	| { type: 'DIP_DYE'; payload: DyeStage }
	| { type: 'UNDO_DYE_STEP' }
	| { type: 'MELT_WAX' }
	| { type: 'SET_SPECIES'; payload: EggSpecies }
	| { type: 'SET_COLOR'; payload: EggColor }
	| { type: 'SET_STRUCTURE'; payload: GridStructure }
	| { type: 'SET_DIVIDER'; payload: DividerStyle }
	| { type: 'SET_SYMMETRY'; payload: SymmetryMode }
	| { type: 'ADD_SYMBOL'; payload: SymbolItem }
	| { type: 'SELECT_SYMBOL'; payload: string | null }
	| { type: 'SET_SYMBOL_POSITION'; payload: { uid: string; x: number; y: number } }
	| { type: 'SET_SYMBOL_SYMMETRY'; payload: SymmetryMode }
	| { type: 'SET_SYMBOL_COLOR'; payload: SymbolColor }
	| { type: 'ROTATE_SYMBOL'; payload: number }
	| { type: 'SET_SYMBOL_ROTATION'; payload: number }
	| { type: 'SCALE_SYMBOL'; payload: number }
	| { type: 'REMOVE_SELECTED' }
	| { type: 'REMOVE_SYMBOL_BY_UID'; payload: string }
	| { type: 'LOAD_PYSANKA'; payload: { pysanka: SavedPysanka; mode: 'edit' | 'copy' } }
	| { type: 'RESET' }
	| { type: 'SET_SYMBOL_SCALE'; payload: number };

const initialState: PysankaState = {
	step: 1,
	maxUnlockedStep: 1,
	config: {
		species: 'chicken',
		color: 'white',
		structure: 'freestyle',
		divider: null,
		symmetry: 'none',
		mode: 'sketch',
		dyeStage: 'base',
		isWaxMelted: false,
		placedSymbols: [],
	},
	dyeHistory: [],
	selectedUid: null,
	editingId: null,
	draftTitle: '',
	draftAuthor: '',
};

function pysankaReducer(state: PysankaState, action: Action): PysankaState {
	switch (action.type) {
		case 'SET_STEP': {
			if (action.payload > state.maxUnlockedStep) return state;
			return { ...state, step: action.payload };
		}

		case 'UNLOCK_AND_GO_STEP': {
			const nextMax =
				action.payload > state.maxUnlockedStep ? action.payload : state.maxUnlockedStep;
			return {
				...state,
				step: action.payload,
				maxUnlockedStep: nextMax,
			};
		}

		case 'SET_MODE':
			return {
				...state,
				config: {
					...state.config,
					mode: action.payload,
					isWaxMelted: action.payload === 'wax' ? false : state.config.isWaxMelted,
				},
			};

		case 'DIP_DYE': {
			const nextStage = action.payload;
			if (nextStage === state.config.dyeStage && !state.config.isWaxMelted) {
				return state;
			}
			return {
				...state,
				dyeHistory: [...state.dyeHistory, state.config.dyeStage],
				config: {
					...state.config,
					dyeStage: nextStage,
					isWaxMelted: false,
				},
			};
		}

		case 'UNDO_DYE_STEP': {
			if (state.config.isWaxMelted) {
				return {
					...state,
					config: {
						...state.config,
						isWaxMelted: false,
					},
				};
			}

			if (state.dyeHistory.length === 0) return state;

			const prevStage = state.dyeHistory[state.dyeHistory.length - 1];
			const nextHistory = state.dyeHistory.slice(0, -1);
			const prevIdx = getStageIndex(prevStage);
			const fallbackColor = getWaxSymbolColor(
				prevStage,
				state.config.species,
				state.config.color
			);

			const updatedSymbols = state.config.placedSymbols.map((sym) => {
				const symStage: DyeStage =
					!sym.color ||
					sym.color === 'white' ||
					sym.color === 'brown' ||
					sym.color === 'quail' ||
					sym.color === 'original'
						? 'base'
						: sym.color;
				if (getStageIndex(symStage) > prevIdx) {
					return { ...sym, color: fallbackColor };
				}
				return sym;
			});

			return {
				...state,
				dyeHistory: nextHistory,
				config: {
					...state.config,
					dyeStage: prevStage,
					isWaxMelted: false,
					placedSymbols: updatedSymbols,
				},
			};
		}

		case 'MELT_WAX':
			return {
				...state,
				config: {
					...state.config,
					isWaxMelted: true,
				},
			};

		case 'SET_SPECIES': {
			const nextColor = action.payload === 'quail' ? null : state.config.color || 'white';
			const updatedSymbols =
				state.config.mode === 'wax'
					? state.config.placedSymbols.map((item) =>
							item.color === 'white' || item.color === 'brown' || item.color === 'quail'
								? { ...item, color: getWaxSymbolColor('base', action.payload, nextColor) }
								: item
						)
					: state.config.placedSymbols;

			return {
				...state,
				config: {
					...state.config,
					species: action.payload,
					color: nextColor,
					placedSymbols: updatedSymbols,
				},
			};
		}

		case 'SET_COLOR': {
			const updatedSymbols =
				state.config.mode === 'wax'
					? state.config.placedSymbols.map((item) =>
							item.color === 'white' || item.color === 'brown' || item.color === 'quail'
								? { ...item, color: getWaxSymbolColor('base', state.config.species, action.payload) }
								: item
						)
					: state.config.placedSymbols;

			return {
				...state,
				config: {
					...state.config,
					color: action.payload,
					placedSymbols: updatedSymbols,
				},
			};
		}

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
			const startX = state.config.symmetry !== 'none' ? 37 : 50;
			const startY = state.config.symmetry !== 'none' ? 39 : 50;

			const defaultColor: SymbolColor =
				state.config.mode === 'wax'
					? getWaxSymbolColor(
							state.config.dyeStage,
							state.config.species,
							state.config.color
						)
					: 'red';

			const newPlaced = {
				uid: newUid,
				symbolId: action.payload.id,
				imageUrl: action.payload.imageUrl,
				name: action.payload.name,
				x: startX,
				y: startY,
				scale: 1,
				rotation: 0,
				symmetry: state.config.symmetry,
				color: defaultColor,
			};
			return {
				...state,
				config: {
					...state.config,
					isWaxMelted: state.config.mode === 'wax' ? false : state.config.isWaxMelted,
					placedSymbols: [...state.config.placedSymbols, newPlaced],
				},
				selectedUid: newUid,
			};
		}

		case 'SELECT_SYMBOL':
			return { ...state, selectedUid: action.payload };

		case 'SET_SYMBOL_POSITION':
			return {
				...state,
				config: {
					...state.config,
					placedSymbols: state.config.placedSymbols.map((item) =>
						item.uid === action.payload.uid
							? {
									...item,
									x: action.payload.x,
									y: action.payload.y,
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

		case 'SET_SYMBOL_COLOR': {
			if (!state.selectedUid) return state;
			return {
				...state,
				config: {
					...state.config,
					placedSymbols: state.config.placedSymbols.map((item) =>
						item.uid === state.selectedUid
							? { ...item, color: action.payload }
							: item
					),
				},
			};
		}

		case 'ROTATE_SYMBOL': {
			if (!state.selectedUid) return state;
			return {
				...state,
				config: {
					...state.config,
					placedSymbols: state.config.placedSymbols.map((item) => {
						if (item.uid !== state.selectedUid) return item;
						const nextRot = (((item.rotation || 0) + action.payload + 180) % 360) - 180;
						return { ...item, rotation: Math.round(nextRot) };
					}),
				},
			};
		}

		case 'SET_SYMBOL_ROTATION': {
			if (!state.selectedUid) return state;
			return {
				...state,
				config: {
					...state.config,
					placedSymbols: state.config.placedSymbols.map((item) =>
						item.uid === state.selectedUid
							? { ...item, rotation: action.payload }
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

		case 'SET_SYMBOL_SCALE': {
			if (!state.selectedUid) return state;
			return {
				...state,
				config: {
					...state.config,
					placedSymbols: state.config.placedSymbols.map((item) =>
						item.uid === state.selectedUid
							? {
									...item,
									scale: Math.min(2, Math.max(0.4, Number(action.payload.toFixed(2)))),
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

		case 'REMOVE_SYMBOL_BY_UID': {
			return {
				...state,
				config: {
					...state.config,
					placedSymbols: state.config.placedSymbols.filter(
						(item) => item.uid !== action.payload
					),
				},
				selectedUid: state.selectedUid === action.payload ? null : state.selectedUid,
			};
		}

		case 'LOAD_PYSANKA': {
			const { pysanka, mode } = action.payload;
			const clonedSymbols = pysanka.placedSymbols.map((sym, idx) => ({
				...sym,
				uid: mode === 'copy' ? `sym-${Date.now()}-${idx}` : sym.uid,
				rotation: sym.rotation || 0,
				symmetry: sym.symmetry || pysanka.symmetry || 'none',
				color: sym.color || 'original',
			}));

			return {
				step: 3,
				maxUnlockedStep: 3,
				config: {
					species: pysanka.species,
					color: pysanka.species === 'quail' ? null : pysanka.color || 'white',
					structure: pysanka.structure,
					divider: pysanka.structure === 'freestyle' ? null : pysanka.divider || 'line',
					symmetry: pysanka.symmetry || 'none',
					mode: pysanka.mode || 'sketch',
					dyeStage: pysanka.dyeStage || 'base',
					isWaxMelted: pysanka.isWaxMelted ?? true,
					placedSymbols: clonedSymbols,
				},
				dyeHistory: pysanka.dyeStage && pysanka.dyeStage !== 'base' ? ['base'] : [],
				selectedUid: clonedSymbols[0]?.uid || null,
				editingId: mode === 'edit' ? pysanka.id : null,
				draftTitle: mode === 'copy' ? `${pysanka.title} (copy)` : pysanka.title,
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
