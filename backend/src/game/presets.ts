import { RolePreset, RoleName } from './types';

export const ROLE_PRESETS: RolePreset[] = [
  {
    name: 'Classic',
    description: 'Basic mafia game with essential roles',
    minPlayers: 7,
    maxPlayers: 10,
    roles: ['villager', 'mafia', 'sheriff', 'medic'],
  },
  {
    name: 'Standard',
    description: 'Standard game with common roles',
    minPlayers: 8,
    maxPlayers: 12,
    roles: ['villager', 'mafia', 'sheriff', 'medic', 'vigilante', 'bodyguard'],
  },
  {
    name: 'Advanced',
    description: 'Advanced game with more complex roles',
    minPlayers: 10,
    maxPlayers: 16,
    roles: [
      'villager',
      'mafia',
      'godfather',
      'mafioso',
      'sheriff',
      'medic',
      'vigilante',
      'bodyguard',
      'mayor',
      'detective',
      'escort',
      'lookout',
    ],
  },
  {
    name: 'Chaos',
    description: 'Chaotic game with neutral roles',
    minPlayers: 9,
    maxPlayers: 15,
    roles: [
      'villager',
      'mafia',
      'sheriff',
      'medic',
      'vigilante',
      'jester',
      'serial_killer',
      'mayor',
      'bodyguard',
    ],
  },
  {
    name: 'Mafia Heavy',
    description: 'More mafia roles for larger games',
    minPlayers: 12,
    maxPlayers: 16,
    roles: [
      'villager',
      'mafia',
      'godfather',
      'mafioso',
      'consigliere',
      'janitor',
      'framer',
      'sheriff',
      'medic',
      'vigilante',
      'bodyguard',
      'mayor',
      'detective',
      'escort',
    ],
  },
];

export function getRecommendedPreset(playerCount: number): RolePreset | null {
  const suitablePresets = ROLE_PRESETS.filter(
    preset => playerCount >= preset.minPlayers && playerCount <= preset.maxPlayers
  );

  if (suitablePresets.length === 0) {
    return null;
  }

  // Return the preset with the closest maxPlayers to playerCount
  return suitablePresets.reduce((closest, current) => {
    const closestDiff = Math.abs(closest.maxPlayers - playerCount);
    const currentDiff = Math.abs(current.maxPlayers - playerCount);
    return currentDiff < closestDiff ? current : closest;
  });
}

export function generateRolesFromPreset(
  preset: RolePreset,
  playerCount: number
): RoleName[] {
  const roles: RoleName[] = [];
  const roleCounts: Record<RoleName, number> = {} as Record<RoleName, number>;

  // Initialize counts
  preset.roles.forEach(role => {
    roleCounts[role] = 0;
  });

  // Calculate distribution
  const uniqueRoles = [...new Set(preset.roles)];
  const baseCount = Math.floor(playerCount / uniqueRoles.length);
  const remainder = playerCount % uniqueRoles.length;

  uniqueRoles.forEach((role, index) => {
    roleCounts[role] = baseCount + (index < remainder ? 1 : 0);
  });

  // Generate role list
  Object.entries(roleCounts).forEach(([role, count]) => {
    for (let i = 0; i < count; i++) {
      roles.push(role as RoleName);
    }
  });

  // Shuffle roles
  for (let i = roles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [roles[i], roles[j]] = [roles[j], roles[i]];
  }

  return roles.slice(0, playerCount);
}

