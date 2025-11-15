export type Alignment = 'town' | 'mafia' | 'neutral';

export type RoleName =
  | 'villager'
  | 'mafia'
  | 'sheriff'
  | 'medic'
  | 'vigilante'
  | 'bodyguard'
  | 'jester'
  | 'serial_killer'
  | 'mayor'
  | 'detective'
  | 'escort'
  | 'lookout'
  | 'investigator'
  | 'consigliere'
  | 'godfather'
  | 'janitor'
  | 'framer'
  | 'disguiser'
  | 'forger'
  | 'blackmailer'
  | 'consort'
  | 'mafioso';

export type GamePhase = 'waiting' | 'night' | 'day' | 'finished';
export type ActionType = 
  | 'kill'
  | 'protect'
  | 'investigate'
  | 'roleblock'
  | 'redirect'
  | 'heal'
  | 'reveal'
  | 'vote'
  | 'no_action';

export interface Role {
  name: RoleName;
  displayName: string;
  alignment: Alignment;
  description: string;
  nightAction?: ActionType;
  canSelfTarget?: boolean;
  priority: number; // Lower = higher priority
}

export interface HouseRules {
  sheriffExactRole: boolean; // false = alignment only
  medicCanSelfHeal: boolean;
  mafiaKnowRoles: boolean;
  nightPhaseDuration: number; // seconds
  dayPhaseDuration: number; // seconds
  discussionDuration: number; // seconds
  votingDuration: number; // seconds
  deadCanSpectate: boolean;
  deadCanChat: boolean;
  anonymousVoting: boolean;
  tieBreaking: 'no_lynch' | 'host_decides' | 'random';
}

export interface NightAction {
  playerId: string;
  actionType: ActionType;
  targetId?: string;
  result?: any;
}

export interface Vote {
  voterId: string;
  targetId?: string; // null = no vote
}

export interface GameState {
  gameId: string;
  phase: GamePhase;
  dayNumber: number;
  phaseNumber: number;
  players: PlayerState[];
  nightActions: NightAction[];
  votes: Vote[];
  events: GameEvent[];
  winners?: Alignment[];
}

export interface PlayerState {
  id: string;
  userId: string;
  role: RoleName;
  alignment: Alignment;
  isAlive: boolean;
  isConnected: boolean;
  isSpectator: boolean;
  revealed?: boolean;
}

export interface GameEvent {
  type: string;
  description: string;
  data?: any;
  timestamp: Date;
}

export interface RolePreset {
  name: string;
  description: string;
  minPlayers: number;
  maxPlayers: number;
  roles: RoleName[];
}

