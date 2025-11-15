import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { PrismaClient } from '@prisma/client';
import { generateRoomCode } from '../utils/roomCode';

const router = Router();
const prisma = new PrismaClient();

// Create room
router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { name, isPublic, maxPlayers } = req.body;

    const room = await prisma.room.create({
      data: {
        name: name || 'Mafia Game Room',
        code: generateRoomCode(),
        isPublic: isPublic !== false,
        maxPlayers: maxPlayers || 16,
        hostId: req.userId!,
        players: {
          create: {
            userId: req.userId!,
          },
        },
      },
      include: {
        host: {
          select: { id: true, username: true, avatar: true },
        },
        players: {
          include: {
            user: {
              select: { id: true, username: true, avatar: true },
            },
          },
        },
      },
    });

    res.status(201).json(room);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create room' });
  }
});

// Get public rooms
router.get('/public', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const rooms = await prisma.room.findMany({
      where: {
        isPublic: true,
        status: 'waiting',
      },
      include: {
        host: {
          select: { id: true, username: true, avatar: true },
        },
        players: {
          include: {
            user: {
              select: { id: true, username: true, avatar: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    res.json(rooms);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch rooms' });
  }
});

// Get room by code
router.get('/code/:code', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const room = await prisma.room.findUnique({
      where: { code: req.params.code.toUpperCase() },
      include: {
        host: {
          select: { id: true, username: true, avatar: true },
        },
        players: {
          include: {
            user: {
              select: { id: true, username: true, avatar: true },
            },
          },
        },
      },
    });

    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }

    res.json(room);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch room' });
  }
});

// Join room
router.post('/:id/join', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const room = await prisma.room.findUnique({
      where: { id: req.params.id },
      include: { players: true },
    });

    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }

    if (room.status !== 'waiting') {
      return res.status(400).json({ error: 'Room is not accepting players' });
    }

    if (room.players.length >= room.maxPlayers) {
      return res.status(400).json({ error: 'Room is full' });
    }

    // Check if already in room
    const existingPlayer = room.players.find(p => p.userId === req.userId);
    if (existingPlayer) {
      return res.status(400).json({ error: 'Already in room' });
    }

    await prisma.roomPlayer.create({
      data: {
        roomId: room.id,
        userId: req.userId!,
      },
    });

    const updatedRoom = await prisma.room.findUnique({
      where: { id: room.id },
      include: {
        host: {
          select: { id: true, username: true, avatar: true },
        },
        players: {
          include: {
            user: {
              select: { id: true, username: true, avatar: true },
            },
          },
        },
      },
    });

    res.json(updatedRoom);
  } catch (error) {
    res.status(500).json({ error: 'Failed to join room' });
  }
});

// Leave room
router.post('/:id/leave', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const room = await prisma.room.findUnique({
      where: { id: req.params.id },
    });

    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }

    if (room.hostId === req.userId) {
      return res.status(400).json({ error: 'Host cannot leave room' });
    }

    await prisma.roomPlayer.deleteMany({
      where: {
        roomId: room.id,
        userId: req.userId!,
      },
    });

    res.json({ message: 'Left room successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to leave room' });
  }
});

export default router;

