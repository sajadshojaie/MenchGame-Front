export type PlayerCount = 2 | 3 | 4 | 5 | 6;
export type TokenCount = 1 | 2 | 3 | 4 | 5;
export type GameMode = "ludo" | "snakes";
export type SnakesTransport = readonly [number, number];

export interface SnakesLayout {
  ladders: ReadonlyArray<SnakesTransport>;
  snakes: ReadonlyArray<SnakesTransport>;
}

export type MatchStatus = "lobby" | "playing" | "finished";

export type TurnPhase = "lobby" | "roll" | "move";

export interface Player {
  id: string;
  name: string;
  seat: number;
  kind: "human" | "bot";
  peerId: string | null;
  connected: boolean;
}

export interface Token {
  id: string;
  playerId: string;
  seat: number;
  /** Also the yard slot. */
  index: number;
  /**
   * -1 yard
   * 0 .. trackLength-1 shared track (0 is this seat's start)
   * trackLength .. trackLength+homeLength-1 colored home lane.
   * A token is finished when it parks in that lane, from the last house backward.
   * In snakes mode: -1 waiting, 1 .. 100 board squares.
   */
  progress: number;
}

export interface LastMove {
  id: number;
  tokenId: string;
  seat: number;
  from: number;
  to: number;
  /** Square reached by the die, before a snake or ladder transports the token. */
  landing?: number;
  capturedIds: string[];
}

export interface PlayerStats {
  rolls: number;
  sixes: number;
  captures: Record<string, number>;
}

export interface GameState {
  revision: number;
  gameMode: GameMode;
  snakesLayout: SnakesLayout;
  roomId: string | null;
  hostId: string;
  maxPlayers: PlayerCount;
  tokenCount: TokenCount;
  status: MatchStatus;
  rollTimerEnabled: boolean;
  players: Player[];
  tokens: Token[];
  currentPlayerIndex: number;
  /** Seat index of the player who rolled the dice currently on the table. */
  rollerIndex: number;
  dice: number | null;
  rollId: number;
  phase: TurnPhase;
  consecutiveSixes: number;
  /** Players who have already brought a token out of the yard. */
  introducedIds: string[];
  /** Failed yard rolls per player, before their first token comes out. */
  openingMisses: Record<string, number>;
  rankings: string[];
  busyUntil: number;
  /** Epoch ms when the current human must have rolled. 0 while it is not their roll. */
  rollDeadline: number;
  moveSeq: number;
  lastMove: LastMove | null;
  playerStats: Record<string, PlayerStats>;
}

export interface SeatSetup {
  name: string;
  kind: "human" | "bot";
  seat?: number;
}

export type Intent =
  | { type: "roll" }
  | { type: "pass" }
  | { type: "move"; tokenId: string }
  | { type: "start" }
  | { type: "add-bot" }
  | { type: "rematch" }
  | { type: "set-roll-timer"; enabled: boolean }
  | { type: "set-token-count"; count: TokenCount }
  | { type: "set-game-mode"; mode: GameMode }
  | { type: "set-player-seat"; playerId: string; seat: number }
  | { type: "remove-player"; playerId: string };

export interface LegalMove {
  tokenId: string;
  from: number;
  to: number;
  landing?: number;
  captures: string[];
  finishes: boolean;
}

export interface Point {
  x: number;
  y: number;
}

export interface TrackCell {
  index: number;
  x: number;
  y: number;
  size: number;
  /** Clockwise degrees so the square's top points outward. */
  rotation: number;
  zone: number;
  safe: boolean;
  startFor: number | null;
  star: boolean;
}

export interface HomeCell {
  x: number;
  y: number;
  size: number;
  rotation: number;
  seat: number;
  homeIndex: number;
}

export interface YardLayout {
  seat: number;
  polygon: Point[];
  slots: Point[];
  label: Point;
  /** Width available for the name, in viewBox units. */
  labelWidth: number;
  /** Grid rect for the classic board; null on radial boards. */
  frame: { x: number; y: number; w: number; h: number } | null;
}

export interface BoardLayout {
  playerCount: PlayerCount;
  viewBox: number;
  shape: "square" | "polygon";
  trackLength: number;
  homeLength: number;
  cellSize: number;
  track: TrackCell[];
  homes: HomeCell[][];
  yards: YardLayout[];
  starts: number[];
  safeIndices: number[];
  starIndices: number[];
  center: Point & { r: number };
  outline: Point[];
  /** Unit scale used by radial boards; 1 on the classic grid. */
  rotation: number[];
}
