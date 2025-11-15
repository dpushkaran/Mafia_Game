'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import api from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { Socket } from 'socket.io-client';

interface GameState {
  phase: string;
  dayNumber: number;
  players: Array<{
    id: string;
    userId: string;
    role?: string;
    alignment: string;
    isAlive: boolean;
  }>;
  events: Array<{
    type: string;
    description: string;
  }>;
  winners?: string[];
}

export default function GamePage() {
  const router = useRouter();
  const params = useParams();
  const { user, token } = useAuthStore();
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedTarget, setSelectedTarget] = useState<string | null>(null);

  useEffect(() => {
    if (!user || !token) {
      router.push('/auth/login');
      return;
    }

    const sock = getSocket(token);
    setSocket(sock);

    sock.emit('game:join', params.id);

    sock.on('game:state', (state: GameState) => {
      setGameState(state);
      setLoading(false);
    });

    sock.on('error', (error: { message: string }) => {
      alert(error.message);
    });

    return () => {
      sock.off('game:state');
      sock.off('error');
    };
  }, [params.id, user, token]);

  const submitNightAction = (actionType: string) => {
    if (!socket || !selectedTarget) return;

    socket.emit('game:night:action', {
      gameId: params.id,
      actionType,
      targetId: selectedTarget,
    });
  };

  const submitVote = () => {
    if (!socket) return;

    socket.emit('game:vote', {
      gameId: params.id,
      targetId: selectedTarget || undefined,
    });
  };

  const processPhase = () => {
    if (!socket) return;

    socket.emit('game:process:phase', params.id);
  };

  if (loading || !gameState) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p>Loading game...</p>
      </div>
    );
  }

  const currentPlayer = gameState.players.find((p) => p.userId === user?.id);
  const alivePlayers = gameState.players.filter((p) => p.isAlive);
  const isNight = gameState.phase === 'night';
  const isDay = gameState.phase === 'day';
  const isFinished = gameState.phase === 'finished';

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h1 className="text-2xl font-bold">
              {isNight ? `Night ${gameState.dayNumber}` : `Day ${gameState.dayNumber}`}
            </h1>
            {isFinished && gameState.winners && (
              <div className="text-xl font-semibold text-primary-600">
                {gameState.winners[0].charAt(0).toUpperCase() + gameState.winners[0].slice(1)} Wins!
              </div>
            )}
          </div>

          {currentPlayer && (
            <div className="mb-4 p-4 bg-primary-50 rounded-lg">
              <p className="font-semibold">Your Role: {currentPlayer.role || 'Unknown'}</p>
              <p className="text-sm text-gray-600">Alignment: {currentPlayer.alignment}</p>
              <p className="text-sm text-gray-600">
                Status: {currentPlayer.isAlive ? 'Alive' : 'Dead'}
              </p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2">
            <div className="bg-white rounded-lg shadow-md p-6 mb-6">
              <h2 className="text-xl font-semibold mb-4">Players</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {gameState.players.map((player) => (
                  <button
                    key={player.id}
                    onClick={() => setSelectedTarget(player.id)}
                    disabled={!player.isAlive || !currentPlayer?.isAlive}
                    className={`p-4 rounded-lg border-2 transition-colors ${
                      selectedTarget === player.id
                        ? 'border-primary-600 bg-primary-50'
                        : 'border-gray-200 hover:border-gray-300'
                    } ${
                      !player.isAlive ? 'opacity-50' : ''
                    }`}
                  >
                    <div className="font-semibold">
                      {player.userId === user?.id ? 'You' : `Player ${player.id.slice(0, 8)}`}
                    </div>
                    <div className="text-sm text-gray-600">
                      {player.isAlive ? 'Alive' : 'Dead'}
                    </div>
                    {player.role && currentPlayer?.id === player.id && (
                      <div className="text-xs text-primary-600 mt-1">{player.role}</div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold mb-4">Game Events</h2>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {gameState.events.map((event, index) => (
                  <div key={index} className="p-2 bg-gray-50 rounded">
                    <p className="text-sm">{event.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="md:col-span-1">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold mb-4">Actions</h2>

              {isNight && currentPlayer?.isAlive && (
                <div className="space-y-4">
                  <p className="text-sm text-gray-600 mb-4">
                    Select a target and choose your action
                  </p>
                  <button
                    onClick={() => submitNightAction('kill')}
                    disabled={!selectedTarget}
                    className="w-full py-2 px-4 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50"
                  >
                    Kill
                  </button>
                  <button
                    onClick={() => submitNightAction('protect')}
                    disabled={!selectedTarget}
                    className="w-full py-2 px-4 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
                  >
                    Protect
                  </button>
                  <button
                    onClick={() => submitNightAction('investigate')}
                    disabled={!selectedTarget}
                    className="w-full py-2 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                  >
                    Investigate
                  </button>
                  <button
                    onClick={() => submitNightAction('roleblock')}
                    disabled={!selectedTarget}
                    className="w-full py-2 px-4 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 disabled:opacity-50"
                  >
                    Roleblock
                  </button>
                  <button
                    onClick={() => submitNightAction('no_action')}
                    className="w-full py-2 px-4 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                  >
                    No Action
                  </button>
                </div>
              )}

              {isDay && currentPlayer?.isAlive && (
                <div className="space-y-4">
                  <p className="text-sm text-gray-600 mb-4">
                    Select a player to vote for (or skip)
                  </p>
                  <button
                    onClick={submitVote}
                    className="w-full py-2 px-4 bg-primary-600 text-white rounded-md hover:bg-primary-700"
                  >
                    {selectedTarget ? 'Vote' : 'Skip Vote'}
                  </button>
                </div>
              )}

              {currentPlayer?.id === gameState.players[0]?.id && (
                <button
                  onClick={processPhase}
                  disabled={isFinished}
                  className="w-full mt-4 py-2 px-4 bg-purple-600 text-white rounded-md hover:bg-purple-700 disabled:opacity-50"
                >
                  Process Phase
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

