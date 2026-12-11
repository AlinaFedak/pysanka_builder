import { GridStructure, SymmetryMode } from '@/types/pysanka';

export interface Point2D {
	x: number;
	y: number;
	isPrimary: boolean;
}

const CENTER_X = 50;
const CENTER_Y = 51;
const ASPECT_Y = 1.25; // співвідношення висоти до ширини полотна 400x500

function clampCoord(val: number): number {
	return Math.min(92, Math.max(8, Number(val.toFixed(2))));
}

function rotatePoints(x: number, y: number, count: number, stepMultiplier = 1): Point2D[] {
	const ux = x - CENTER_X;
	const uy = (y - CENTER_Y) * ASPECT_Y;
	const result: Point2D[] = [];

	for (let i = 0; i < count; i++) {
		const idx = i * stepMultiplier;
		const angle = (idx * 2 * Math.PI) / (count * stepMultiplier);
		const rx = ux * Math.cos(angle) - uy * Math.sin(angle);
		const ry = ux * Math.sin(angle) + uy * Math.cos(angle);

		result.push({
			x: clampCoord(CENTER_X + rx),
			y: clampCoord(CENTER_Y + ry / ASPECT_Y),
			isPrimary: i === 0,
		});
	}

	return result;
}

function deduplicatePoints(points: Point2D[]): Point2D[] {
	const unique: Point2D[] = [];
	for (const pt of points) {
		const exists = unique.some(
			(u) => Math.abs(u.x - pt.x) < 0.8 && Math.abs(u.y - pt.y) < 0.8
		);
		if (!exists) {
			unique.push(pt);
		}
	}
	return unique;
}

export function getSymmetryPositions(
	x: number,
	y: number,
	structure: GridStructure,
	symmetry: SymmetryMode
): Point2D[] {
	const primary: Point2D = { x, y, isPrimary: true };

	if (symmetry === 'none') {
		return [primary];
	}

	if (symmetry === 'mirror') {
		return deduplicatePoints([
			primary,
			{ x: clampCoord(100 - x), y, isPrimary: false },
		]);
	}

	if (structure === 'freestyle') {
		return [primary];
	}

	if (structure === 'halves') {
		if (symmetry === 'alternate') {
			return [primary];
		}
		return deduplicatePoints([
			primary,
			{ x: clampCoord(100 - x), y, isPrimary: false },
		]);
	}

	if (structure === 'quarters') {
		const mirrorX = clampCoord(100 - x);
		const mirrorY = clampCoord(CENTER_Y * 2 - y);

		if (symmetry === 'alternate') {
			return deduplicatePoints([
				primary,
				{ x: mirrorX, y: mirrorY, isPrimary: false },
			]);
		}

		return deduplicatePoints([
			primary,
			{ x: mirrorX, y, isPrimary: false },
			{ x: mirrorX, y: mirrorY, isPrimary: false },
			{ x: x, y: mirrorY, isPrimary: false },
		]);
	}

	if (structure === 'eighths') {
		const pts =
			symmetry === 'alternate'
				? rotatePoints(x, y, 4, 2)
				: rotatePoints(x, y, 8, 1);
		return deduplicatePoints(pts);
	}

	if (structure === 'sixteenths') {
		const pts =
			symmetry === 'alternate'
				? rotatePoints(x, y, 8, 2)
				: rotatePoints(x, y, 16, 1);
		return deduplicatePoints(pts);
	}

	return [primary];
}