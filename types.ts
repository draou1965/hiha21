
export interface GroundingSource {
  title: string;
  uri: string;
  isVideo?: boolean;
}

export interface SportsEvent {
  title: string;
  time: string;
  league: string;
  status: 'Live' | 'Upcoming' | 'Finished';
  summary: string;
}

export interface Competition {
  id: string;
  name: string;
  category: string;
  icon: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  sources?: GroundingSource[];
}

export interface StoryboardPanel {
  id: string;
  sceneDescription: string;
  imageUrl?: string;
  isLoading: boolean;
}

export interface MatchStats {
  possession: string; // e.g. "55% - 45%"
  shotsOnTarget: string; // e.g. "6 - 4"
  corners: string;
  fouls: string;
  yellowCards?: string;
}

export interface MatchDetails {
  summary: string;
  lineups: string;
  events: string[];
  stats: MatchStats;
  sources: GroundingSource[];
  homeLogo?: string;
  awayLogo?: string;
}

export interface NewsArticle {
  title: string;
  summary: string;
  url: string;
  source: string;
  timeAgo?: string;
  category: string;
  isVideo?: boolean;
}

export type AppView = 'home' | 'competition' | 'search' | 'veo' | 'storyboard' | 'ai-analyst';
