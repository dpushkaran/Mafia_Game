# Mafia Game

A comprehensive multiplayer Mafia game with AI-driven storytelling, featuring a complete lobby system, role management, and automated game logic.

## Features

### Core Features
- **User Authentication**: Create accounts, login, and manage profiles
- **Friend System**: Add friends, send friend requests, and manage friendships
- **Lobby System**: Create public or private rooms, join games, and manage player lists
- **Role System**: Support for all classic roles (Mafia, Sheriff, Medic, Villager) and advanced roles (Vigilante, Bodyguard, Jester, Serial Killer, Mayor, etc.)
- **Automatic Role Assignment**: Role presets with automatic recommendations based on party size
- **Game Engine**: Fully automated game logic with structured phases (night/day), action resolution, voting, and win conditions
- **Rules Engine**: Configurable house rules (Sheriff results, Medic self-heal, Mafia knowledge, timers, tie-breaking, etc.)
- **AI Storytelling**: Dynamic story narration with multiple themes (detective noir, medieval village, sci-fi colony, pirate island)
- **Real-time Communication**: WebSocket-based real-time updates, chat system (mafia-only, global, proximity-based)
- **Spectator Mode**: Dead players can spectate games
- **Reconnect Handling**: Players can reconnect to ongoing games
- **Post-game Analytics**: Voting patterns, accuracy, role performance, and event logs
- **Progression System**: Match history, badges, achievements, unlockable themes, seasonal events

## Tech Stack

### Backend
- **Node.js** with **Express**
- **Socket.io** for real-time communication
- **PostgreSQL** with **Prisma** ORM
- **TypeScript**
- **OpenAI API** for story generation

### Frontend
- **Next.js 14** with **React**
- **TypeScript**
- **Tailwind CSS**
- **Zustand** for state management
- **Socket.io Client** for real-time updates

## Setup Instructions

### Prerequisites
- Node.js 18+ and npm
- PostgreSQL database
- OpenAI API key (for story generation)

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

Edit `.env` and configure:
- `DATABASE_URL`: PostgreSQL connection string
- `JWT_SECRET`: Secret key for JWT tokens
- `OPENAI_API_KEY`: Your OpenAI API key
- `PORT`: Server port (default: 3001)
- `FRONTEND_URL`: Frontend URL (default: http://localhost:3000)

4. Set up the database:
```bash
npm run prisma:generate
npm run prisma:migrate
```

5. Start the development server:
```bash
npm run dev
```

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

The frontend will be available at `http://localhost:3000`

### Running Both Servers

From the root directory:
```bash
npm run install:all  # Install all dependencies
npm run dev          # Run both backend and frontend
```

## Project Structure

```
Mafia_Game/
├── backend/
│   ├── src/
│   │   ├── game/          # Game logic (engine, roles, rules, presets)
│   │   ├── routes/        # API routes (auth, users, rooms, games)
│   │   ├── socket/        # WebSocket handlers
│   │   ├── services/      # AI service for story generation
│   │   ├── middleware/    # Auth, error handling
│   │   └── utils/         # Utility functions
│   ├── prisma/
│   │   └── schema.prisma  # Database schema
│   └── package.json
├── frontend/
│   ├── app/               # Next.js app directory
│   │   ├── auth/          # Authentication pages
│   │   ├── lobby/         # Lobby pages
│   │   └── game/          # Game pages
│   ├── components/        # React components
│   ├── store/            # Zustand stores
│   ├── lib/              # Utilities (API, socket)
│   └── package.json
└── package.json
```

## Game Flow

1. **Lobby**: Players create/join rooms, configure game settings
2. **Role Assignment**: Host selects role preset or custom roles
3. **Night Phase**: Players submit night actions privately
4. **Day Phase**: Discussion and voting
5. **Resolution**: Game engine processes actions and votes
6. **Win Conditions**: Check for winners, continue or end game
7. **Post-game**: Analytics, story summary, progression updates

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user

### Users
- `GET /api/users/me` - Get current user
- `PATCH /api/users/me` - Update profile
- `GET /api/users/me/friends` - Get friends list
- `POST /api/users/:id/friend-request` - Send friend request
- `GET /api/users/me/match-history` - Get match history

### Rooms
- `POST /api/rooms` - Create room
- `GET /api/rooms/public` - Get public rooms
- `GET /api/rooms/code/:code` - Get room by code
- `POST /api/rooms/:id/join` - Join room
- `POST /api/rooms/:id/leave` - Leave room

### Games
- `GET /api/games/:id` - Get game details
- `GET /api/games/:id/analytics` - Get game analytics

## Socket Events

### Client → Server
- `join:room` - Join a room
- `game:start` - Start a game
- `game:join` - Join a game
- `game:night:action` - Submit night action
- `game:vote` - Submit vote
- `game:process:phase` - Process current phase (host only)
- `chat:message` - Send chat message

### Server → Client
- `room:joined` - Confirmed room join
- `game:started` - Game has started
- `game:state` - Game state update
- `chat:message` - New chat message
- `error` - Error occurred

## Development

### Database Migrations
```bash
cd backend
npm run prisma:migrate
```

### View Database
```bash
cd backend
npm run prisma:studio
```

## License

MIT

