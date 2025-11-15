import { HouseRules, GameState, NightAction, Vote, PlayerState, Alignment } from './types';
import { getRole } from './roles';

export class RulesEngine {
  private rules: HouseRules;

  constructor(rules: HouseRules) {
    this.rules = rules;
  }

  // Process all night actions
  processNightActions(state: GameState, actions: NightAction[]): GameEvent[] {
    const events: GameEvent[] = [];
    const kills: Set<string> = new Set();
    const protections: Set<string> = new Set();
    const roleblocks: Set<string> = new Set();
    const investigations: Map<string, any> = new Map();

    // Sort actions by priority
    const sortedActions = actions
      .filter(action => {
        const player = state.players.find(p => p.id === action.playerId);
        return player && player.isAlive && !player.isSpectator;
      })
      .sort((a, b) => {
        const playerA = state.players.find(p => p.id === a.playerId);
        const playerB = state.players.find(p => p.id === b.playerId);
        if (!playerA || !playerB) return 0;
        const roleA = getRole(playerA.role);
        const roleB = getRole(playerB.role);
        return (roleA.priority || 100) - (roleB.priority || 100);
      });

    // Process roleblocks first
    sortedActions.forEach(action => {
      if (action.actionType === 'roleblock' && action.targetId) {
        roleblocks.add(action.targetId);
      }
    });

    // Process protections
    sortedActions.forEach(action => {
      if (action.actionType === 'protect' && action.targetId) {
        if (!roleblocks.has(action.playerId)) {
          protections.add(action.targetId);
        }
      }
    });

    // Process kills
    sortedActions.forEach(action => {
      if (action.actionType === 'kill' && action.targetId) {
        if (!roleblocks.has(action.playerId)) {
          const target = state.players.find(p => p.id === action.targetId);
          if (target && target.isAlive) {
            kills.add(action.targetId);
          }
        }
      }
    });

    // Process investigations
    sortedActions.forEach(action => {
      if (action.actionType === 'investigate' && action.targetId) {
        if (!roleblocks.has(action.playerId)) {
          const investigator = state.players.find(p => p.id === action.playerId);
          const target = state.players.find(p => p.id === action.targetId);
          if (investigator && target) {
            const result = this.getInvestigationResult(
              investigator.role,
              target.role,
              target.alignment
            );
            investigations.set(action.playerId, {
              targetId: action.targetId,
              result,
            });
          }
        }
      }
    });

    // Resolve kills (check protections)
    kills.forEach(targetId => {
      if (!protections.has(targetId)) {
        const target = state.players.find(p => p.id === targetId);
        if (target) {
          target.isAlive = false;
          events.push({
            type: 'kill',
            description: `${target.userId} was killed during the night.`,
            data: { playerId: targetId },
            timestamp: new Date(),
          });
        }
      } else {
        events.push({
          type: 'protected',
          description: `Someone was protected from a kill.`,
          data: { targetId },
          timestamp: new Date(),
        });
      }
    });

    // Store investigation results
    investigations.forEach((result, playerId) => {
      events.push({
        type: 'investigation',
        description: 'Investigation completed.',
        data: { playerId, ...result },
        timestamp: new Date(),
      });
    });

    return events;
  }

  // Get investigation result based on role and house rules
  private getInvestigationResult(
    investigatorRole: string,
    targetRole: string,
    targetAlignment: Alignment
  ): any {
    // Sheriff investigation
    if (investigatorRole === 'sheriff') {
      if (this.rules.sheriffExactRole) {
        return { role: targetRole, alignment: targetAlignment };
      } else {
        return { alignment: targetAlignment };
      }
    }

    // Other investigative roles get exact role
    return { role: targetRole, alignment: targetAlignment };
  }

  // Process votes and determine lynch
  processVotes(state: GameState, votes: Vote[]): GameEvent[] {
    const events: GameEvent[] = [];
    const voteCounts: Map<string, number> = new Map();
    const alivePlayers = state.players.filter(p => p.isAlive && !p.isSpectator);

    // Count votes
    votes.forEach(vote => {
      if (vote.targetId) {
        const current = voteCounts.get(vote.targetId) || 0;
        voteCounts.set(vote.targetId, current + 1);
      }
    });

    // Find highest vote count
    let maxVotes = 0;
    let targets: string[] = [];

    voteCounts.forEach((count, targetId) => {
      if (count > maxVotes) {
        maxVotes = count;
        targets = [targetId];
      } else if (count === maxVotes) {
        targets.push(targetId);
      }
    });

    // Check for tie
    if (targets.length > 1) {
      return this.handleTie(state, targets, this.rules.tieBreaking);
    }

    // Lynch target
    if (targets.length === 1 && maxVotes > 0) {
      const target = state.players.find(p => p.id === targets[0]);
      if (target) {
        target.isAlive = false;
        events.push({
          type: 'lynch',
          description: `${target.userId} was lynched.`,
          data: { playerId: targets[0], role: target.role },
          timestamp: new Date(),
        });
      }
    } else {
      events.push({
        type: 'no_lynch',
        description: 'No one was lynched today.',
        timestamp: new Date(),
      });
    }

    return events;
  }

  // Handle tie scenarios
  private handleTie(
    state: GameState,
    targets: string[],
    tieBreaking: string
  ): GameEvent[] {
    const events: GameEvent[] = [];

    switch (tieBreaking) {
      case 'no_lynch':
        events.push({
          type: 'tie_no_lynch',
          description: 'A tie occurred. No one was lynched.',
          data: { targets },
          timestamp: new Date(),
        });
        break;

      case 'host_decides':
        events.push({
          type: 'tie_host_decides',
          description: 'A tie occurred. Host must decide.',
          data: { targets },
          timestamp: new Date(),
        });
        break;

      case 'random':
        const randomTarget = targets[Math.floor(Math.random() * targets.length)];
        const target = state.players.find(p => p.id === randomTarget);
        if (target) {
          target.isAlive = false;
          events.push({
            type: 'lynch',
            description: `${target.userId} was randomly lynched due to a tie.`,
            data: { playerId: randomTarget, role: target.role },
            timestamp: new Date(),
          });
        }
        break;
    }

    return events;
  }

  // Check win conditions
  checkWinConditions(state: GameState): Alignment[] | null {
    const alivePlayers = state.players.filter(p => p.isAlive && !p.isSpectator);
    const townAlive = alivePlayers.filter(p => p.alignment === 'town').length;
    const mafiaAlive = alivePlayers.filter(p => p.alignment === 'mafia').length;
    const neutralAlive = alivePlayers.filter(p => p.alignment === 'neutral').length;

    // Mafia wins if they equal or outnumber town
    if (mafiaAlive >= townAlive && mafiaAlive > 0) {
      return ['mafia'];
    }

    // Town wins if all mafia are dead
    if (mafiaAlive === 0 && townAlive > 0) {
      return ['town'];
    }

    // Serial killer wins if alone
    const serialKiller = alivePlayers.find(
      p => p.role === 'serial_killer' && p.isAlive
    );
    if (serialKiller && alivePlayers.length === 1) {
      return ['neutral'];
    }

    // Jester wins if lynched (handled separately)
    // No win condition met
    return null;
  }
}

