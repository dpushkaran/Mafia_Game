import OpenAI from 'openai';
import { RoleName } from '../game/types';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface StoryRequest {
  type: 'intro' | 'night_event' | 'death' | 'twist' | 'summary';
  theme: string;
  gameData?: {
    players?: Array<{ username: string; role: string }>;
    events?: Array<{ type: string; description: string }>;
    dayNumber?: number;
    phase?: string;
  };
  context?: string;
}

export class AIService {
  async generateStory(request: StoryRequest): Promise<string> {
    const prompt = this.buildPrompt(request);

    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: this.getSystemPrompt(request.theme),
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.8,
        max_tokens: 500,
      });

      return completion.choices[0]?.message?.content || 'Story generation failed';
    } catch (error) {
      console.error('AI story generation error:', error);
      return this.getFallbackStory(request);
    }
  }

  private getSystemPrompt(theme: string): string {
    const themePrompts: Record<string, string> = {
      classic: 'You are a narrator for a classic mafia game. Write engaging, mysterious stories.',
      detective_noir: 'You are a narrator in a 1940s detective noir setting. Use dark, atmospheric language with shadows, cigarette smoke, and rain-soaked streets.',
      medieval_village: 'You are a narrator in a medieval village setting. Use language fitting knights, peasants, and medieval intrigue.',
      sci_fi_colony: 'You are a narrator on a futuristic space colony. Use sci-fi terminology and futuristic imagery.',
      pirate_island: 'You are a narrator on a pirate island. Use nautical language, treasure, and swashbuckling adventure.',
    };

    return (
      themePrompts[theme] ||
      'You are a creative narrator for a mafia-style game. Write engaging stories that match the theme.'
    );
  }

  private buildPrompt(request: StoryRequest): string {
    switch (request.type) {
      case 'intro':
        return this.buildIntroPrompt(request);
      case 'night_event':
        return this.buildNightEventPrompt(request);
      case 'death':
        return this.buildDeathPrompt(request);
      case 'twist':
        return this.buildTwistPrompt(request);
      case 'summary':
        return this.buildSummaryPrompt(request);
      default:
        return 'Generate a story for this game.';
    }
  }

  private buildIntroPrompt(request: StoryRequest): string {
    const players = request.gameData?.players || [];
    return `Write an engaging introduction for a ${request.theme} themed mafia game. 
    The game has ${players.length} players: ${players.map(p => p.username).join(', ')}.
    Set the scene and create atmosphere. Keep it to 2-3 paragraphs.`;
  }

  private buildNightEventPrompt(request: StoryRequest): string {
    const events = request.gameData?.events || [];
    return `Write a narrative description of the night's events in a ${request.theme} theme.
    Events: ${events.map(e => e.description).join('; ')}
    Create a cohesive story that ties these events together. Keep it mysterious and atmospheric.`;
  }

  private buildDeathPrompt(request: StoryRequest): string {
    return `Write a dramatic death scene in a ${request.theme} theme.
    ${request.context || 'A player has died.'}
    Make it engaging and fitting the theme. 1-2 paragraphs.`;
  }

  private buildTwistPrompt(request: StoryRequest): string {
    return `Write a plot twist narrative in a ${request.theme} theme.
    ${request.context || 'An unexpected event has occurred.'}
    Make it surprising and dramatic. 1-2 paragraphs.`;
  }

  private buildSummaryPrompt(request: StoryRequest): string {
    const events = request.gameData?.events || [];
    return `Write a complete game summary in a ${request.theme} theme.
    The game lasted ${request.gameData?.dayNumber || 0} days.
    Events: ${events.map(e => e.description).join('; ')}
    Create a satisfying conclusion that wraps up the story. 3-4 paragraphs.`;
  }

  private getFallbackStory(request: StoryRequest): string {
    const fallbacks: Record<string, string> = {
      intro: `Welcome to the ${request.theme} themed game. The night is dark, and danger lurks in the shadows.`,
      night_event: 'The night passed quietly, but not without incident.',
      death: 'A life was lost in the darkness.',
      twist: 'An unexpected turn of events has changed everything.',
      summary: 'The game has concluded. The story is complete.',
    };

    return fallbacks[request.type] || 'The story continues...';
  }
}

export const aiService = new AIService();

