import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// Get game by ID
router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const game = await prisma.game.findUnique({
      where: { id: req.params.id },
      include: {
        players: {
          include: {
            user: {
              select: { id: true, username: true, avatar: true },
            },
          },
        },
        events: true,
        story: true,
      },
    });

    if (!game) {
      return res.status(404).json({ error: 'Game not found' });
    }

    res.json(game);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch game' });
  }
});

// Get game analytics
router.get('/:id/analytics', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const analytics = await prisma.gameAnalytics.findUnique({
      where: { gameId: req.params.id },
    });

    if (!analytics) {
      return res.status(404).json({ error: 'Analytics not found' });
    }

    res.json(analytics);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

export default router;

