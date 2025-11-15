import { Server, Socket } from 'socket.io';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { GameEngine } from '../game/gameEngine';
import { HouseRules } from '../game/types';

const activeGames = new Map<string, GameEngine>();
const userSockets = new Map<string, Socket[]>();

interface AuthenticatedSocket extends Socket {
  userId?: string;
}

export function setupSocketHandlers(io: Server, prisma: PrismaClient) {
  // Authentication middleware
  io.use(async (socket: AuthenticatedSocket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication error'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string };
      socket.userId = decoded.userId;
      next();
    } catch (error) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    console.log(`User connected: ${socket.userId}`);

    // Track user sockets
    if (!userSockets.has(socket.userId!)) {
      userSockets.set(socket.userId!, []);
    }
    userSockets.get(socket.userId!)!.push(socket);

    // Join room
    socket.on('join:room', async (roomId: string) => {
      socket.join(`room:${roomId}`);
      socket.emit('room:joined', { roomId });
    });

    // Leave room
    socket.on('leave:room', (roomId: string) => {
      socket.leave(`room:${roomId}`);
      socket.emit('room:left', { roomId });
    });

    // Start game
    socket.on('game:start', async (data: { roomId: string; rules?: HouseRules; rolePreset?: string; customRoles?: string[] }) => {
      try {
        const room = await prisma.room.findUnique({
          where: { id: data.roomId },
          include: { host: true, players: true },
        });

        if (!room || room.hostId !== socket.userId) {
          socket.emit('error', { message: 'Only host can start the game' });
          return;
        }

        if (room.players.length < 4) {
          socket.emit('error', { message: 'Need at least 4 players to start' });
          return;
        }

        // Create game
        const game = await prisma.game.create({
          data: {
            roomId: room.id,
            hostId: room.hostId,
            status: 'waiting',
            phase: 0,
            dayNumber: 0,
            theme: 'classic',
            houseRules: data.rules || getDefaultHouseRules(),
          },
        });

        // Update room
        await prisma.room.update({
          where: { id: room.id },
          data: { gameId: game.id, status: 'in-game' },
        });

        // Initialize game engine
        const gameEngine = new GameEngine(game.id, prisma, data.rules || getDefaultHouseRules());
        await gameEngine.initialize(room.id, data.rolePreset, data.customRoles as any);
        activeGames.set(game.id, gameEngine);

        // Notify all players
        io.to(`room:${room.id}`).emit('game:started', { gameId: game.id });
      } catch (error) {
        console.error('Error starting game:', error);
        socket.emit('error', { message: 'Failed to start game' });
      }
    });

    // Join game
    socket.on('game:join', async (gameId: string) => {
      try {
        const game = await prisma.game.findUnique({
          where: { id: gameId },
          include: { players: true },
        });

        if (!game) {
          socket.emit('error', { message: 'Game not found' });
          return;
        }

        const player = game.players.find(p => p.userId === socket.userId);
        if (!player) {
          socket.emit('error', { message: 'Not a player in this game' });
          return;
        }

        socket.join(`game:${gameId}`);
        
        const gameEngine = activeGames.get(gameId);
        if (gameEngine) {
          const state = gameEngine.getStateForPlayer(player.id);
          socket.emit('game:state', state);
        }
      } catch (error) {
        socket.emit('error', { message: 'Failed to join game' });
      }
    });

    // Submit night action
    socket.on('game:night:action', async (data: { gameId: string; actionType: string; targetId?: string }) => {
      try {
        const gameEngine = activeGames.get(data.gameId);
        if (!gameEngine) {
          socket.emit('error', { message: 'Game not found' });
          return;
        }

        const game = await prisma.game.findUnique({
          where: { id: data.gameId },
          include: { players: true },
        });

        const player = game?.players.find(p => p.userId === socket.userId);
        if (!player) {
          socket.emit('error', { message: 'Not a player in this game' });
          return;
        }

        await gameEngine.submitNightAction(player.id, data.actionType, data.targetId);
        
        // Notify player
        const state = gameEngine.getStateForPlayer(player.id);
        socket.emit('game:state', state);
      } catch (error) {
        socket.emit('error', { message: 'Failed to submit action' });
      }
    });

    // Submit vote
    socket.on('game:vote', async (data: { gameId: string; targetId?: string }) => {
      try {
        const gameEngine = activeGames.get(data.gameId);
        if (!gameEngine) {
          socket.emit('error', { message: 'Game not found' });
          return;
        }

        const game = await prisma.game.findUnique({
          where: { id: data.gameId },
          include: { players: true },
        });

        const player = game?.players.find(p => p.userId === socket.userId);
        if (!player) {
          socket.emit('error', { message: 'Not a player in this game' });
          return;
        }

        await gameEngine.submitVote(player.id, data.targetId);
        
        // Broadcast updated state to all players
        const state = gameEngine.getState();
        io.to(`game:${data.gameId}`).emit('game:state', state);
      } catch (error) {
        socket.emit('error', { message: 'Failed to submit vote' });
      }
    });

    // Process phase (host only)
    socket.on('game:process:phase', async (gameId: string) => {
      try {
        const gameEngine = activeGames.get(gameId);
        if (!gameEngine) {
          socket.emit('error', { message: 'Game not found' });
          return;
        }

        const game = await prisma.game.findUnique({
          where: { id: gameId },
        });

        if (game?.hostId !== socket.userId) {
          socket.emit('error', { message: 'Only host can process phases' });
          return;
        }

        const state = gameEngine.getState();
        let newState;

        if (state.phase === 'night') {
          newState = await gameEngine.processNightPhase();
        } else if (state.phase === 'day') {
          newState = await gameEngine.processDayPhase();
        } else {
          socket.emit('error', { message: 'Invalid phase' });
          return;
        }

        // Broadcast to all players
        io.to(`game:${gameId}`).emit('game:state', newState);
      } catch (error) {
        socket.emit('error', { message: 'Failed to process phase' });
      }
    });

    // Chat messages
    socket.on('chat:message', async (data: { roomId?: string; gameId?: string; message: string; type?: string }) => {
      try {
        const messageData = {
          userId: socket.userId,
          message: data.message,
          timestamp: new Date(),
          type: data.type || 'public',
        };

        if (data.roomId) {
          io.to(`room:${data.roomId}`).emit('chat:message', messageData);
        } else if (data.gameId) {
          // Game chat - check if mafia-only
          if (data.type === 'mafia') {
            // Only send to mafia players
        const game = await prisma.game.findUnique({
          where: { id: data.gameId },
          include: { 
            players: { 
              include: { 
                user: {
                  select: { id: true, username: true, avatar: true }
                }
              } 
            } 
          },
        });

            const mafiaPlayers = game?.players.filter(p => p.alignment === 'mafia') || [];
            mafiaPlayers.forEach(player => {
              const sockets = userSockets.get(player.userId) || [];
              sockets.forEach(s => s.emit('chat:message', messageData));
            });
          } else {
            io.to(`game:${data.gameId}`).emit('chat:message', messageData);
          }
        }
      } catch (error) {
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Disconnect
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.userId}`);
      
      // Remove socket from tracking
      const sockets = userSockets.get(socket.userId!);
      if (sockets) {
        const index = sockets.indexOf(socket);
        if (index > -1) {
          sockets.splice(index, 1);
        }
        if (sockets.length === 0) {
          userSockets.delete(socket.userId!);
        }
      }
    });
  });
}

function getDefaultHouseRules(): HouseRules {
  return {
    sheriffExactRole: false,
    medicCanSelfHeal: false,
    mafiaKnowRoles: true,
    nightPhaseDuration: 60,
    dayPhaseDuration: 300,
    discussionDuration: 180,
    votingDuration: 120,
    deadCanSpectate: true,
    deadCanChat: false,
    anonymousVoting: false,
    tieBreaking: 'no_lynch',
  };
}

