import { PrismaClient } from '@prisma/client';
import { GameState, GamePhase, HouseRules, NightAction, Vote, PlayerState } from './types';
import { RulesEngine } from './rulesEngine';
import { generateRolesFromPreset, getRecommendedPreset } from './presets';
import { RoleName } from './types';

export class GameEngine {
  private state: GameState;
  private rulesEngine: RulesEngine;
  private prisma: PrismaClient;

  constructor(gameId: string, prisma: PrismaClient, rules: HouseRules) {
    this.prisma = prisma;
    this.rulesEngine = new RulesEngine(rules);
    this.state = {
      gameId,
      phase: 'waiting',
      dayNumber: 0,
      phaseNumber: 0,
      players: [],
      nightActions: [],
      votes: [],
      events: [],
    };
  }

  // Initialize game with players and roles
  async initialize(roomId: string, rolePreset?: string, customRoles?: RoleName[]) {
    const room = await this.prisma.room.findUnique({
      where: { id: roomId },
      include: { players: { include: { user: true } } },
    });

    if (!room) {
      throw new Error('Room not found');
    }

    const playerCount = room.players.length;
    let roles: RoleName[];

    if (customRoles && customRoles.length === playerCount) {
      roles = customRoles;
    } else {
      const preset = getRecommendedPreset(playerCount);
      if (!preset) {
        throw new Error('No suitable role preset found');
      }
      roles = generateRolesFromPreset(preset, playerCount);
    }

    // Shuffle roles
    for (let i = roles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [roles[i], roles[j]] = [roles[j], roles[i]];
    }

    // Create game players
    const gamePlayers = await Promise.all(
      room.players.map(async (roomPlayer, index) => {
        const role = roles[index];
        const { getRole } = await import('./roles');
        const roleDef = getRole(role);

        return await this.prisma.gamePlayer.create({
          data: {
            gameId: this.state.gameId,
            userId: roomPlayer.userId,
            role,
            alignment: roleDef.alignment,
            isAlive: true,
            isConnected: true,
          },
        });
      })
    );

    // Initialize state
    this.state.players = gamePlayers.map(gp => ({
      id: gp.id,
      userId: gp.userId,
      role: gp.role as RoleName,
      alignment: gp.alignment as any,
      isAlive: gp.isAlive,
      isConnected: gp.isConnected,
      isSpectator: gp.isSpectator || false,
    }));

    this.state.phase = 'night';
    this.state.dayNumber = 1;
    this.state.phaseNumber = 1;

    // Update game in database
    await this.prisma.game.update({
      where: { id: this.state.gameId },
      data: {
        status: 'night',
        phase: 1,
        dayNumber: 1,
      },
    });

    return this.getState();
  }

  // Submit night action
  async submitNightAction(playerId: string, actionType: string, targetId?: string) {
    const player = this.state.players.find(p => p.id === playerId);
    if (!player || !player.isAlive || this.state.phase !== 'night') {
      throw new Error('Invalid action');
    }

    // Remove existing action from this player
    this.state.nightActions = this.state.nightActions.filter(
      a => a.playerId !== playerId
    );

    // Add new action
    if (actionType !== 'no_action') {
      this.state.nightActions.push({
        playerId,
        actionType: actionType as any,
        targetId,
      });
    }

    // Save to database
    if (actionType !== 'no_action' && targetId) {
      await this.prisma.nightAction.create({
        data: {
          gameId: this.state.gameId,
          playerId,
          actionType,
          targetId,
          phase: this.state.phaseNumber,
          dayNumber: this.state.dayNumber,
        },
      });
    }

    return this.getState();
  }

  // Process night phase
  async processNightPhase() {
    if (this.state.phase !== 'night') {
      throw new Error('Not in night phase');
    }

    // Process all night actions
    const events = this.rulesEngine.processNightActions(
      this.state,
      this.state.nightActions
    );

    // Save events
    for (const event of events) {
      await this.prisma.gameEvent.create({
        data: {
          gameId: this.state.gameId,
          eventType: event.type,
          description: event.description,
          data: event.data || {},
          phase: this.state.phaseNumber,
          dayNumber: this.state.dayNumber,
        },
      });
    }

    this.state.events.push(...events);

    // Check win conditions
    const winners = this.rulesEngine.checkWinConditions(this.state);
    if (winners) {
      this.state.phase = 'finished';
      this.state.winners = winners;
      await this.prisma.game.update({
        where: { id: this.state.gameId },
        data: { status: 'finished', finishedAt: new Date() },
      });
      return this.getState();
    }

    // Transition to day
    this.state.phase = 'day';
    this.state.phaseNumber++;
    this.state.nightActions = [];

    await this.prisma.game.update({
      where: { id: this.state.gameId },
      data: {
        status: 'day',
        phase: this.state.phaseNumber,
      },
    });

    return this.getState();
  }

  // Submit vote
  async submitVote(voterId: string, targetId?: string) {
    const voter = this.state.players.find(p => p.id === voterId);
    if (!voter || !voter.isAlive || this.state.phase !== 'day') {
      throw new Error('Invalid vote');
    }

    // Remove existing vote
    this.state.votes = this.state.votes.filter(v => v.voterId !== voterId);

    // Add new vote
    this.state.votes.push({ voterId, targetId });

    // Save to database
    await this.prisma.vote.create({
      data: {
        gameId: this.state.gameId,
        voterId,
        targetId: targetId || null,
        phase: this.state.phaseNumber,
        dayNumber: this.state.dayNumber,
        isAnonymous: false, // TODO: Use house rules
      },
    });

    return this.getState();
  }

  // Process day phase (voting)
  async processDayPhase() {
    if (this.state.phase !== 'day') {
      throw new Error('Not in day phase');
    }

    // Process votes
    const events = this.rulesEngine.processVotes(this.state, this.state.votes);

    // Save events
    for (const event of events) {
      await this.prisma.gameEvent.create({
        data: {
          gameId: this.state.gameId,
          eventType: event.type,
          description: event.description,
          data: event.data || {},
          phase: this.state.phaseNumber,
          dayNumber: this.state.dayNumber,
        },
      });
    }

    this.state.events.push(...events);

    // Check win conditions
    const winners = this.rulesEngine.checkWinConditions(this.state);
    if (winners) {
      this.state.phase = 'finished';
      this.state.winners = winners;
      await this.prisma.game.update({
        where: { id: this.state.gameId },
        data: { status: 'finished', finishedAt: new Date() },
      });
      return this.getState();
    }

    // Transition to night
    this.state.phase = 'night';
    this.state.dayNumber++;
    this.state.phaseNumber++;
    this.state.votes = [];

    await this.prisma.game.update({
      where: { id: this.state.gameId },
      data: {
        status: 'night',
        phase: this.state.phaseNumber,
        dayNumber: this.state.dayNumber,
      },
    });

    return this.getState();
  }

  // Get current game state
  getState(): GameState {
    return { ...this.state };
  }

  // Get state for specific player (with role visibility)
  getStateForPlayer(playerId: string): Partial<GameState> {
    const player = this.state.players.find(p => p.id === playerId);
    if (!player) {
      return this.getState();
    }

    // Filter players based on what this player can see
    const visiblePlayers = this.state.players.map(p => {
      // Players can always see if someone is alive/dead
      // But role visibility depends on alignment and house rules
      return {
        ...p,
        role: this.canSeeRole(player, p) ? p.role : undefined,
      };
    });

    return {
      ...this.state,
      players: visiblePlayers,
    };
  }

  private canSeeRole(viewer: PlayerState, target: PlayerState): boolean {
    // Mafia can see each other if house rules allow
    // TODO: Implement based on house rules
    if (viewer.alignment === 'mafia' && target.alignment === 'mafia') {
      return true; // Should check house rules
    }
    return false;
  }
}

