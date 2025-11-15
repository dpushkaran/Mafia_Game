'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import api from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { Socket } from 'socket.io-client';

interface Room {
  id: string;
  code: string;
  name: string;
  host: {
    id: string;
    username: string;
  };
  players: Array<{
    user: {
      id: string;
      username: string;
      avatar?: string;
    };
  }>;
  status: string;
  gameId?: string;
}

export default function RoomPage() {
  const router = useRouter();
  const params = useParams();
  const { user, token } = useAuthStore();
  const [room, setRoom] = useState<Room | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !token) {
      router.push('/auth/login');
      return;
    }

    loadRoom();
    const sock = getSocket(token);
    setSocket(sock);

    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, [params.id, user, token]);

  const loadRoom = async () => {
    try {
      const response = await api.get(`/rooms/${params.id}`);
      setRoom(response.data);
      
      if (socket) {
        socket.emit('join:room', params.id);
      }
    } catch (error) {
      console.error('Failed to load room:', error);
      router.push('/lobby');
    } finally {
      setLoading(false);
    }
  };

  const startGame = async () => {
    if (!socket || !room) return;

    socket.emit('game:start', {
      roomId: room.id,
    });
  };

  useEffect(() => {
    if (!socket) return;

    socket.on('game:started', (data: { gameId: string }) => {
      router.push(`/game/${data.gameId}`);
    });

    socket.on('room:joined', () => {
      loadRoom();
    });

    return () => {
      socket.off('game:started');
      socket.off('room:joined');
    };
  }, [socket]);

  if (loading || !room) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p>Loading room...</p>
      </div>
    );
  }

  const isHost = room.host.id === user?.id;
  const canStart = room.players.length >= 4 && isHost && room.status === 'waiting';

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-3xl font-bold">{room.name}</h1>
              <p className="text-gray-600">Room Code: {room.code}</p>
            </div>
            <button
              onClick={() => router.push('/lobby')}
              className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
            >
              Leave Room
            </button>
          </div>

          <div className="mb-6">
            <h2 className="text-xl font-semibold mb-4">Players ({room.players.length})</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {room.players.map((player) => (
                <div
                  key={player.user.id}
                  className="p-4 bg-gray-100 rounded-lg text-center"
                >
                  <div className="font-semibold">{player.user.username}</div>
                  {player.user.id === room.host.id && (
                    <div className="text-xs text-primary-600 mt-1">Host</div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {isHost && (
            <div className="mb-6">
              <h2 className="text-xl font-semibold mb-4">Game Settings</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Role Preset
                  </label>
                  <select className="w-full px-3 py-2 border border-gray-300 rounded-md">
                    <option>Classic</option>
                    <option>Standard</option>
                    <option>Advanced</option>
                    <option>Chaos</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Theme
                  </label>
                  <select className="w-full px-3 py-2 border border-gray-300 rounded-md">
                    <option>Classic</option>
                    <option>Detective Noir</option>
                    <option>Medieval Village</option>
                    <option>Sci-Fi Colony</option>
                    <option>Pirate Island</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {canStart && (
            <button
              onClick={startGame}
              className="w-full py-3 bg-primary-600 text-white rounded-md hover:bg-primary-700 font-semibold text-lg"
            >
              Start Game
            </button>
          )}

          {!canStart && isHost && (
            <div className="text-center text-gray-600 py-4">
              {room.players.length < 4
                ? `Need at least 4 players to start (${room.players.length}/4)`
                : 'Game settings will appear here'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

