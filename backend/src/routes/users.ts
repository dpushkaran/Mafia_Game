import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// Get current user profile
router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: {
        id: true,
        username: true,
        email: true,
        avatar: true,
        createdAt: true,
      },
    });

    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// Get user by ID
router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: {
        id: true,
        username: true,
        avatar: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// Update user profile
router.patch('/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { username, avatar } = req.body;

    const updateData: any = {};
    if (username) updateData.username = username;
    if (avatar !== undefined) updateData.avatar = avatar;

    const user = await prisma.user.update({
      where: { id: req.userId },
      data: updateData,
      select: {
        id: true,
        username: true,
        email: true,
        avatar: true,
      },
    });

    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// Get user's friends
router.get('/me/friends', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const friendships = await prisma.friendship.findMany({
      where: {
        OR: [
          { user1Id: req.userId },
          { user2Id: req.userId },
        ],
      },
      include: {
        user1: {
          select: { id: true, username: true, avatar: true },
        },
        user2: {
          select: { id: true, username: true, avatar: true },
        },
      },
    });

    const friends = friendships.map(friendship => 
      friendship.user1Id === req.userId ? friendship.user2 : friendship.user1
    );

    res.json(friends);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch friends' });
  }
});

// Send friend request
router.post('/:id/friend-request', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const targetUserId = req.params.id;

    if (targetUserId === req.userId) {
      return res.status(400).json({ error: 'Cannot send friend request to yourself' });
    }

    // Check if already friends
    const existingFriendship = await prisma.friendship.findFirst({
      where: {
        OR: [
          { user1Id: req.userId, user2Id: targetUserId },
          { user1Id: targetUserId, user2Id: req.userId },
        ],
      },
    });

    if (existingFriendship) {
      return res.status(400).json({ error: 'Already friends' });
    }

    // Check if request already exists
    const existingRequest = await prisma.friendRequest.findFirst({
      where: {
        OR: [
          { senderId: req.userId, receiverId: targetUserId },
          { senderId: targetUserId, receiverId: req.userId },
        ],
      },
    });

    if (existingRequest) {
      return res.status(400).json({ error: 'Friend request already exists' });
    }

    const friendRequest = await prisma.friendRequest.create({
      data: {
        senderId: req.userId!,
        receiverId: targetUserId,
      },
    });

    res.status(201).json(friendRequest);
  } catch (error) {
    res.status(500).json({ error: 'Failed to send friend request' });
  }
});

// Accept friend request
router.post('/friend-requests/:id/accept', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const request = await prisma.friendRequest.findUnique({
      where: { id: req.params.id },
    });

    if (!request || request.receiverId !== req.userId) {
      return res.status(404).json({ error: 'Friend request not found' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ error: 'Friend request already processed' });
    }

    // Create friendship
    await prisma.friendship.create({
      data: {
        user1Id: request.senderId,
        user2Id: request.receiverId,
      },
    });

    // Update request status
    await prisma.friendRequest.update({
      where: { id: req.params.id },
      data: { status: 'accepted' },
    });

    res.json({ message: 'Friend request accepted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to accept friend request' });
  }
});

// Get match history
router.get('/me/match-history', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const history = await prisma.matchHistory.findMany({
      where: { userId: req.userId },
      orderBy: { playedAt: 'desc' },
      take: 50,
    });

    res.json(history);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch match history' });
  }
});

// Get badges and achievements
router.get('/me/badges', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const badges = await prisma.userBadge.findMany({
      where: { userId: req.userId },
      include: { badge: true },
      orderBy: { earnedAt: 'desc' },
    });

    const achievements = await prisma.achievement.findMany({
      where: { userId: req.userId },
      orderBy: { earnedAt: 'desc' },
    });

    res.json({ badges, achievements });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch badges' });
  }
});

export default router;

