import { Role, RoleName, Alignment } from './types';

export const ROLE_DEFINITIONS: Record<RoleName, Role> = {
  // Town Roles
  villager: {
    name: 'villager',
    displayName: 'Villager',
    alignment: 'town',
    description: 'A simple villager with no special abilities. Vote wisely during the day.',
    priority: 100,
  },
  sheriff: {
    name: 'sheriff',
    displayName: 'Sheriff',
    alignment: 'town',
    description: 'Investigate one player each night to learn their alignment or role.',
    nightAction: 'investigate',
    priority: 5,
  },
  medic: {
    name: 'medic',
    displayName: 'Medic',
    alignment: 'town',
    description: 'Protect one player each night from death.',
    nightAction: 'protect',
    canSelfTarget: false, // Configurable via house rules
    priority: 3,
  },
  vigilante: {
    name: 'vigilante',
    displayName: 'Vigilante',
    alignment: 'town',
    description: 'Kill one player each night. Limited shots.',
    nightAction: 'kill',
    priority: 2,
  },
  bodyguard: {
    name: 'bodyguard',
    displayName: 'Bodyguard',
    alignment: 'town',
    description: 'Protect one player each night. If they are attacked, you die instead.',
    nightAction: 'protect',
    priority: 4,
  },
  mayor: {
    name: 'mayor',
    displayName: 'Mayor',
    alignment: 'town',
    description: 'Your vote counts as two votes. Can reveal yourself once.',
    priority: 10,
  },
  detective: {
    name: 'detective',
    displayName: 'Detective',
    alignment: 'town',
    description: 'Investigate one player each night to learn their role.',
    nightAction: 'investigate',
    priority: 6,
  },
  escort: {
    name: 'escort',
    displayName: 'Escort',
    alignment: 'town',
    description: 'Roleblock one player each night, preventing their action.',
    nightAction: 'roleblock',
    priority: 1,
  },
  lookout: {
    name: 'lookout',
    displayName: 'Lookout',
    alignment: 'town',
    description: 'Watch one player each night to see who visits them.',
    nightAction: 'investigate',
    priority: 7,
  },
  investigator: {
    name: 'investigator',
    displayName: 'Investigator',
    alignment: 'town',
    description: 'Investigate one player each night to learn their role.',
    nightAction: 'investigate',
    priority: 8,
  },

  // Mafia Roles
  mafia: {
    name: 'mafia',
    displayName: 'Mafia',
    alignment: 'mafia',
    description: 'A member of the mafia. Vote together to eliminate the town.',
    priority: 50,
  },
  godfather: {
    name: 'godfather',
    displayName: 'Godfather',
    alignment: 'mafia',
    description: 'Leader of the mafia. Appears innocent to investigations.',
    priority: 51,
  },
  mafioso: {
    name: 'mafioso',
    displayName: 'Mafioso',
    alignment: 'mafia',
    description: 'Carries out the mafia kill each night.',
    nightAction: 'kill',
    priority: 2,
  },
  consigliere: {
    name: 'consigliere',
    displayName: 'Consigliere',
    alignment: 'mafia',
    description: 'Investigate one player each night to learn their exact role.',
    nightAction: 'investigate',
    priority: 9,
  },
  janitor: {
    name: 'janitor',
    displayName: 'Janitor',
    alignment: 'mafia',
    description: 'Clean up kills, hiding the victim\'s role.',
    priority: 52,
  },
  framer: {
    name: 'framer',
    displayName: 'Framer',
    alignment: 'mafia',
    description: 'Frame one player each night, making them appear guilty.',
    nightAction: 'redirect',
    priority: 10,
  },
  disguiser: {
    name: 'disguiser',
    displayName: 'Disguiser',
    alignment: 'mafia',
    description: 'Appear as a different role when investigated.',
    priority: 53,
  },
  forger: {
    name: 'forger',
    displayName: 'Forger',
    alignment: 'mafia',
    description: 'Forge a player\'s will when they die.',
    priority: 54,
  },
  blackmailer: {
    name: 'blackmailer',
    displayName: 'Blackmailer',
    alignment: 'mafia',
    description: 'Blackmail one player each night, preventing them from speaking.',
    nightAction: 'roleblock',
    priority: 11,
  },
  consort: {
    name: 'consort',
    displayName: 'Consort',
    alignment: 'mafia',
    description: 'Roleblock one player each night.',
    nightAction: 'roleblock',
    priority: 12,
  },

  // Neutral Roles
  jester: {
    name: 'jester',
    displayName: 'Jester',
    alignment: 'neutral',
    description: 'Get yourself lynched to win. You cannot vote.',
    priority: 100,
  },
  serial_killer: {
    name: 'serial_killer',
    displayName: 'Serial Killer',
    alignment: 'neutral',
    description: 'Kill one player each night. Win by being the last one standing.',
    nightAction: 'kill',
    priority: 1,
  },
};

export function getRole(roleName: RoleName): Role {
  return ROLE_DEFINITIONS[roleName];
}

export function getAllRoles(): Role[] {
  return Object.values(ROLE_DEFINITIONS);
}

export function getRolesByAlignment(alignment: Alignment): Role[] {
  return getAllRoles().filter(role => role.alignment === alignment);
}

