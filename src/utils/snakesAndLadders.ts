import type { GameState, LegalMove, Point, SnakesLayout, SnakesTransport } from "@/types/game";

export const SNAKES_GOAL = 100;
export const SNAKES_CELL = 92;
export const TRANSPORT_MS = 1100;

/** Shared by the rules, board artwork and movement animation. */
export const LADDERS: ReadonlyArray<readonly [number, number]> = [
  [3, 24], [13, 46], [33, 49], [42, 63], [50, 69], [62, 81], [74, 92],
];
export const SNAKES: ReadonlyArray<readonly [number, number]> = [
  [27, 5], [40, 2], [54, 31], [73, 51], [86, 36], [98, 79],
];
export const DEFAULT_SNAKES_LAYOUT: SnakesLayout = { ladders: LADDERS, snakes: SNAKES };

const LADDER_COUNT = 7;
const SNAKE_COUNT = 6;
const PATH_GAPS = [42, 38, 34];
const ENDPOINT_GAP = 100;
const SNAKE_PATH_SEGMENTS = 16;

export function createSnakesLayout(random: () => number = Math.random): SnakesLayout {
  for (const pathGap of PATH_GAPS) {
    for (let attempt = 0; attempt < 5; attempt++) {
      const ladders = shuffled([...LADDER_CANDIDATES], random);
      const snakes = shuffled([...SNAKE_CANDIDATES], random);
      const selected: TransportCandidate[] = [];
      const usedEndpoints = new Set<number>();
      const ladderCursor = { index: 0 };
      const snakeCursor = { index: 0 };
      let ladderCount = 0;
      let snakeCount = 0;

      while (ladderCount < LADDER_COUNT || snakeCount < SNAKE_COUNT) {
        const chooseLadder =
          ladderCount < LADDER_COUNT &&
          (snakeCount === SNAKE_COUNT || ladderCount / LADDER_COUNT <= snakeCount / SNAKE_COUNT);
        const preferred = chooseLadder
          ? nextClear(ladders, ladderCursor, selected, usedEndpoints, pathGap)
          : nextClear(snakes, snakeCursor, selected, usedEndpoints, pathGap);
        const candidate =
          preferred ??
          (chooseLadder
            ? nextClear(snakes, snakeCursor, selected, usedEndpoints, pathGap)
            : nextClear(ladders, ladderCursor, selected, usedEndpoints, pathGap));
        if (!candidate) break;

        selected.push(candidate);
        usedEndpoints.add(candidate.pair[0]);
        usedEndpoints.add(candidate.pair[1]);
        if (candidate.isLadder) ladderCount++;
        else snakeCount++;
      }

      if (ladderCount === LADDER_COUNT && snakeCount === SNAKE_COUNT) {
        return {
          ladders: selected.filter((item) => item.isLadder).map((item) => item.pair),
          snakes: selected.filter((item) => !item.isLadder).map((item) => item.pair),
        };
      }
    }
  }

  throw new Error("Could not generate a complete, clear Snakes and Ladders layout.");
}

interface TransportCandidate {
  pair: SnakesTransport;
  isLadder: boolean;
  path: Point[];
}

function ladderCandidates(): TransportCandidate[] {
  const candidates: TransportCandidate[] = [];
  for (let from = 2; from <= 82; from++) {
    for (let to = from + 12; to <= Math.min(from + 28, 96); to++) {
      candidates.push({
        pair: [from, to],
        isLadder: true,
        path: [snakesPoint(from), snakesPoint(to)],
      });
    }
  }
  return candidates;
}

function snakeCandidates(): TransportCandidate[] {
  const candidates: TransportCandidate[] = [];
  for (let to = 2; to <= 87; to++) {
    for (let from = to + 12; from <= Math.min(to + 28, 99); from++) {
      const curve = snakeCurve(from, to);
      candidates.push({
        pair: [from, to],
        isLadder: false,
        path: Array.from({ length: SNAKE_PATH_SEGMENTS + 1 }, (_, index) =>
          curvePoint(curve, index / SNAKE_PATH_SEGMENTS),
        ),
      });
    }
  }
  return candidates;
}

const LADDER_CANDIDATES = ladderCandidates();
const SNAKE_CANDIDATES = snakeCandidates();

function shuffled<T>(items: T[], random: () => number): T[] {
  for (let index = items.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(random() * (index + 1));
    [items[index], items[swapIndex]] = [items[swapIndex], items[index]];
  }
  return items;
}

function nextClear(
  candidates: TransportCandidate[],
  cursor: { index: number },
  selected: TransportCandidate[],
  usedEndpoints: Set<number>,
  pathGap: number,
): TransportCandidate | null {
  while (cursor.index < candidates.length) {
    const candidate = candidates[cursor.index++];
    const [from, to] = candidate.pair;
    if (usedEndpoints.has(from) || usedEndpoints.has(to)) continue;
    if (!endpointsAreClear(candidate, selected)) continue;
    if (selected.some((other) => pathsTooClose(candidate.path, other.path, pathGap))) continue;
    return candidate;
  }
  return null;
}

function endpointsAreClear(candidate: TransportCandidate, selected: TransportCandidate[]): boolean {
  const minDistance = ENDPOINT_GAP * ENDPOINT_GAP;
  const endpoints = [candidate.path[0], candidate.path[candidate.path.length - 1]];
  if (distanceSquared(endpoints[0], endpoints[1]) < minDistance) return false;
  return selected.every((other) => {
    const otherEndpoints = [other.path[0], other.path[other.path.length - 1]];
    return endpoints.every((point) =>
      otherEndpoints.every((otherPoint) => distanceSquared(point, otherPoint) >= minDistance),
    );
  });
}

function pathsTooClose(first: Point[], second: Point[], minimumGap: number): boolean {
  const minimumDistance = minimumGap * minimumGap;
  for (let i = 1; i < first.length; i++) {
    for (let j = 1; j < second.length; j++) {
      if (segmentDistanceSquared(first[i - 1], first[i], second[j - 1], second[j]) < minimumDistance)
        return true;
    }
  }
  return false;
}

function segmentDistanceSquared(a: Point, b: Point, c: Point, d: Point): number {
  if (segmentsIntersect(a, b, c, d)) return 0;
  return Math.min(
    pointSegmentDistanceSquared(a, c, d),
    pointSegmentDistanceSquared(b, c, d),
    pointSegmentDistanceSquared(c, a, b),
    pointSegmentDistanceSquared(d, a, b),
  );
}

function segmentsIntersect(a: Point, b: Point, c: Point, d: Point): boolean {
  const epsilon = 1e-8;
  const abC = cross(a, b, c);
  const abD = cross(a, b, d);
  const cdA = cross(c, d, a);
  const cdB = cross(c, d, b);
  const oppositeSides =
    ((abC > epsilon && abD < -epsilon) || (abC < -epsilon && abD > epsilon)) &&
    ((cdA > epsilon && cdB < -epsilon) || (cdA < -epsilon && cdB > epsilon));
  if (oppositeSides) return true;
  return (
    (Math.abs(abC) <= epsilon && onSegment(a, b, c, epsilon)) ||
    (Math.abs(abD) <= epsilon && onSegment(a, b, d, epsilon)) ||
    (Math.abs(cdA) <= epsilon && onSegment(c, d, a, epsilon)) ||
    (Math.abs(cdB) <= epsilon && onSegment(c, d, b, epsilon))
  );
}

function cross(a: Point, b: Point, c: Point): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

function onSegment(start: Point, end: Point, point: Point, epsilon: number): boolean {
  return (
    point.x >= Math.min(start.x, end.x) - epsilon &&
    point.x <= Math.max(start.x, end.x) + epsilon &&
    point.y >= Math.min(start.y, end.y) - epsilon &&
    point.y <= Math.max(start.y, end.y) + epsilon
  );
}

function pointSegmentDistanceSquared(point: Point, start: Point, end: Point): number {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return distanceSquared(point, start);
  const projection = Math.max(
    0,
    Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared),
  );
  return distanceSquared(point, { x: start.x + projection * dx, y: start.y + projection * dy });
}

function distanceSquared(a: Point, b: Point): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

export function snakesPoint(square: number): Point {
  const index = Math.max(0, Math.min(SNAKES_GOAL - 1, square - 1));
  const row = Math.floor(index / 10);
  const column = row % 2 === 0 ? index % 10 : 9 - index % 10;
  return { x: 40 + (column + 0.5) * SNAKES_CELL, y: 20 + (9 - row + 0.5) * SNAKES_CELL };
}

export function waitingPoint(seat: number): Point {
  return { x: 85 + seat * 166, y: 966 };
}

/** The same curve drives the snake artwork and the token sliding down it. */
export function snakeCurve(from: number, to: number): [Point, Point, Point, Point] {
  const a = snakesPoint(from);
  const b = snakesPoint(to);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy) || 1;
  const bend = Math.min(105, length * 0.32);
  const nx = -dy / length * bend;
  const ny = dx / length * bend;
  return [a, { x: a.x + dx / 3 + nx, y: a.y + dy / 3 + ny },
    { x: a.x + dx * 2 / 3 - nx, y: a.y + dy * 2 / 3 - ny }, b];
}

export function curvePoint(points: [Point, Point, Point, Point], t: number): Point {
  const [a, b, c, d] = points;
  const s = 1 - t;
  return {
    x: s ** 3 * a.x + 3 * s ** 2 * t * b.x + 3 * s * t ** 2 * c.x + t ** 3 * d.x,
    y: s ** 3 * a.y + 3 * s ** 2 * t * b.y + 3 * s * t ** 2 * c.y + t ** 3 * d.y,
  };
}

export function snakesLegalMoves(state: GameState, dice: number): LegalMove[] {
  const player = state.players[state.currentPlayerIndex];
  const token = state.tokens.find((item) => item.playerId === player?.id);
  if (!token || token.progress >= SNAKES_GOAL) return [];
  if (token.progress < 0 && dice !== 6) return [];
  const landing = token.progress < 0 ? 1 : token.progress + dice;
  if (landing > SNAKES_GOAL) return [];
  const layout = state.snakesLayout ?? DEFAULT_SNAKES_LAYOUT;
  const transports = new Map<number, number>([...layout.ladders, ...layout.snakes]);
  const to = transports.get(landing) ?? landing;
  const captures = state.tokens
    .filter((other) => other.playerId !== player.id && other.progress === to)
    .map((other) => other.id);
  return [{ tokenId: token.id, from: token.progress, landing, to, captures, finishes: to === SNAKES_GOAL }];
}
