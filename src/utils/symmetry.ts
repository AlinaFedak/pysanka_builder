import { EggSpecies, GridStructure, SymmetryMode } from '@/types/pysanka';

export interface Point2D {
	x: number;
	y: number;
	rotation: number;
	copyIndex: number;
	isPrimary: boolean;
}

const CENTER_X = 50;
const CENTER_Y = 51;
const ASPECT_Y = 1.25; // співвідношення висоти до ширини полотна 4:5
const TAPER_FACTOR = 0.14;

const EGG_AXES: Record<EggSpecies, { rx: number; ry: number }> = {
	chicken: { rx: 33.75, ry: 37.0 },
	goose: { rx: 35.5, ry: 41.6 },
	quail: { rx: 26.25, ry: 29.0 },
};

function smoothstep(edge0: number, edge1: number, x: number): number {
	const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
	return t * t * (3 - 2 * t);
}

function getHybridScales(u: number, v: number, species: EggSpecies): { sx: number; sy: number } {
	const { rx, ry } = EGG_AXES[species];
	const rCircle = Math.min(rx, ry / ASPECT_Y);
	const r = Math.hypot(u, v);
	const blend = smoothstep(0.15, 0.92, r);
	const taper = Math.max(0.55, 1 + TAPER_FACTOR * v);

	const sx = (1 - blend) * rCircle + blend * (rx * taper);
	const sy = (1 - blend) * (rCircle / ASPECT_Y) + blend * ry;
	return { sx, sy };
}

function fromHybridNormalized(u: number, v: number, species: EggSpecies): { x: number; y: number } {
	const { sx, sy } = getHybridScales(u, v, species);
	return {
		x: Number((CENTER_X + u * sx).toFixed(2)),
		y: Number((CENTER_Y + v * sy).toFixed(2)),
	};
}

function toHybridNormalized(x: number, y: number, species: EggSpecies): { u: number; v: number } {
	const { rx, ry } = EGG_AXES[species];
	let u = (x - CENTER_X) / rx;
	let v = (y - CENTER_Y) / ry;

	for (let i = 0; i < 8; i++) {
		const { sx, sy } = getHybridScales(u, v, species);
		u = (x - CENTER_X) / sx;
		v = (y - CENTER_Y) / sy;
	}

	return { u, v };
}

export function isInsideEgg(x: number, y: number, species: EggSpecies = 'chicken'): boolean {
	const { rx, ry } = EGG_AXES[species];
	const v = (y - CENTER_Y) / ry;
	const taper = Math.max(0.55, 1 + TAPER_FACTOR * v);
	const u = (x - CENTER_X) / (rx * taper);
	return u * u + v * v <= 1.04;
}

export function isSymbolInsideEgg(
	x: number,
	y: number,
	species: EggSpecies = 'chicken',
	_scale = 1
): boolean {
	return isInsideEgg(x, y, species);
}

function normalizeAngle(deg: number): number {
	const wrapped = ((deg % 360) + 360) % 360;
	return wrapped > 180 ? wrapped - 360 : wrapped;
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
	symmetry: SymmetryMode,
	species: EggSpecies = 'chicken',
	baseRotation = 0
): Point2D[] {
	const primary: Point2D = {
		x,
		y,
		rotation: normalizeAngle(baseRotation),
		copyIndex: 0,
		isPrimary: true,
	};

	if (symmetry === 'none') {
		return [primary];
	}

	const { u, v } = toHybridNormalized(x, y, species);

	if (symmetry === 'mirror') {
		const right = fromHybridNormalized(-u, v, species);
		return deduplicatePoints([
			primary,
			{
				x: right.x,
				y: right.y,
				rotation: normalizeAngle(-baseRotation),
				copyIndex: 1,
				isPrimary: false,
			},
		]);
	}

	if (structure === 'freestyle') {
		return [primary];
	}

	if (structure === 'halves') {
		if (symmetry === 'alternate') {
			return [primary];
		}
		const right = fromHybridNormalized(-u, v, species);
		return deduplicatePoints([
			primary,
			{
				x: right.x,
				y: right.y,
				rotation: normalizeAngle(-baseRotation),
				copyIndex: 1,
				isPrimary: false,
			},
		]);
	}

	if (structure === 'quarters') {
		if (symmetry === 'alternate') {
			const diag = fromHybridNormalized(-u, -v, species);
			return deduplicatePoints([
				primary,
				{
					x: diag.x,
					y: diag.y,
					rotation: normalizeAngle(baseRotation + 180),
					copyIndex: 1,
					isPrimary: false,
				},
			]);
		}

		const topRight = fromHybridNormalized(-u, v, species);
		const bottomRight = fromHybridNormalized(-u, -v, species);
		const bottomLeft = fromHybridNormalized(u, -v, species);

		return deduplicatePoints([
			primary,
			{
				x: topRight.x,
				y: topRight.y,
				rotation: normalizeAngle(-baseRotation),
				copyIndex: 1,
				isPrimary: false,
			},
			{
				x: bottomRight.x,
				y: bottomRight.y,
				rotation: normalizeAngle(baseRotation + 180),
				copyIndex: 2,
				isPrimary: false,
			},
			{
				x: bottomLeft.x,
				y: bottomLeft.y,
				rotation: normalizeAngle(180 - baseRotation),
				copyIndex: 3,
				isPrimary: false,
			},
		]);
	}

	if (structure === 'eighths' || structure === 'sixteenths') {
		const totalSectors = structure === 'eighths' ? 8 : 16;
		const stepMultiplier = symmetry === 'alternate' ? 2 : 1;
		const count = totalSectors / stepMultiplier;
		const result: Point2D[] = [];

		for (let i = 0; i < count; i++) {
			const angleRad = (i * stepMultiplier * 2 * Math.PI) / totalSectors;
			const angleDeg = (i * stepMultiplier * 360) / totalSectors;
			const ru = u * Math.cos(angleRad) - v * Math.sin(angleRad);
			const rv = u * Math.sin(angleRad) + v * Math.cos(angleRad);
			const pos = fromHybridNormalized(ru, rv, species);

			result.push({
				x: pos.x,
				y: pos.y,
				rotation: normalizeAngle(baseRotation + angleDeg),
				copyIndex: i,
				isPrimary: i === 0,
			});
		}

		return deduplicatePoints(result);
	}

	return [primary];
}

export function invertSymmetryPoint(
	dragX: number,
	dragY: number,
	copyIndex: number,
	structure: GridStructure,
	symmetry: SymmetryMode,
	species: EggSpecies = 'chicken'
): { x: number; y: number } {
	if (copyIndex === 0 || symmetry === 'none') {
		return { x: dragX, y: dragY };
	}

	const { u, v } = toHybridNormalized(dragX, dragY, species);

	if (symmetry === 'mirror' || (structure === 'halves' && copyIndex === 1)) {
		return fromHybridNormalized(-u, v, species);
	}

	if (structure === 'quarters') {
		if (symmetry === 'alternate' && copyIndex === 1) {
			return fromHybridNormalized(-u, -v, species);
		}
		if (copyIndex === 1) return fromHybridNormalized(-u, v, species);
		if (copyIndex === 2) return fromHybridNormalized(-u, -v, species);
		if (copyIndex === 3) return fromHybridNormalized(u, -v, species);
	}

	if (structure === 'eighths' || structure === 'sixteenths') {
		const totalSectors = structure === 'eighths' ? 8 : 16;
		const stepMultiplier = symmetry === 'alternate' ? 2 : 1;
		const angleRad = (copyIndex * stepMultiplier * 2 * Math.PI) / totalSectors;
		const origU = u * Math.cos(angleRad) + v * Math.sin(angleRad);
		const origV = -u * Math.sin(angleRad) + v * Math.cos(angleRad);
		return fromHybridNormalized(origU, origV, species);
	}

	return { x: dragX, y: dragY };
}
