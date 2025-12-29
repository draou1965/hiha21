
import React from 'react';
import { Competition, GroundingSource, NewsArticle, AppView } from '../types';
import LiveScoreTicker from './LiveScoreTicker';
import VeoStudio from './VeoStudio';
import StoryboardCreator from './StoryboardCreator';
import AiAnalyst from './AiAnalyst';
import ShareButton from './ShareButton';

interface MainDashboardProps {
  view: AppView;
  isSearching: boolean;
  highlights: { text: string, sources: GroundingSource[] } | null;
  newsFeed?: NewsArticle[];
  results: { text: string, sources: GroundingSource[] } | null;
  standings: { text: string, sources: GroundingSource[] } | null;
  competition: Competition | null;
  hasFavorites?: boolean;
}

const MainDashboard: React.FC<MainDashboardProps> = ({ 
  view, 
  isSearching, 
  highlights, 
  newsFeed = [],
  results, 
  standings, 
  competition,
  hasFavorites = false
}) => {
  const renderSources = (sources: GroundingSource[]) => {
    if (!sources || sources.length === 0) return null;
    
    const videoSources = sources.filter(s => s.isVideo);
    const webSources = sources.filter(s => !s.isVideo);

    return (
      <div className="mt-8 pt-6 border-t border-black/5 dark:border-white/5 space-y-6">
        {videoSources.length > 0 && (
          <div>
            <h4 className="text-[10px] font-bold text-red-500 dark:text-red-400 uppercase tracking-widest mb-3 flex items-center gap-2">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
              Watch Video Highlights
            </h4>
            <div className="flex flex-wrap gap-3">
              {videoSources.map((source, i) => (
                <a
                  key={i}
                  href={source.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 rounded-xl text-xs font-bold text-red-600 dark:text-red-400 transition-all group"
                >
                  <div className="w-6 h-6 bg-red-600 rounded-full flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform">
                    <svg className="w-3 h-3 fill-current" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </div>
                  {source.title || 'Play Highlights'}
                </a>
              ))}
            </div>
          </div>
        )}

        {webSources.length > 0 && (
          <div>
            <h4 className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-3">Official Reports & Links</h4>
            <div className="flex flex-wrap gap-2">
              {webSources.map((source, i) => (
                <a
                  key={i}
                  href={source.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 border border-black/5 dark:border-white/5 rounded-lg text-[11px] text-emerald-600 dark:text-emerald-400 transition-colors"
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                  {source.title || 'Official Link'}
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const ContentCard = ({ 
    title, 
    text, 
    sources, 
    accentColor = 'emerald',
    badge
  }: { 
    title: string, 
    text: string, 
    sources: GroundingSource[], 
    accentColor?: string,
    badge?: React.ReactNode
  }) => {
    const colorClass = accentColor === 'indigo' ? 'bg-indigo-500' : 
                       accentColor === 'amber' ? 'bg-amber-500' : 'bg-emerald-500';
    return (
      <div className="glass rounded-3xl p-8 animate-in fade-in slide-in-from-bottom-4 duration-500 shadow-sm dark:shadow-none bg-white dark:bg-slate-900/80 border-t-2 border-emerald-500/20">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className={`w-1.5 h-6 ${colorClass} rounded-full`}></div>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">{title}</h2>
          </div>
          <div className="flex items-center gap-2">
            {badge}
            <ShareButton 
              title={title} 
              text={text.substring(0, 100) + "..."} 
              variant={accentColor as any}
            />
          </div>
        </div>
        
        <div className="prose prose-slate dark:prose-invert max-w-none text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap overflow-x-auto text-sm">
          {text}
        </div>
        
        {renderSources(sources)}
      </div>
    );
  };

  const NewsFeedItem = ({ article }: { article: NewsArticle }) => (
    <div className="bg-white dark:bg-slate-900/40 border border-black/5 dark:border-white/5 rounded-2xl p-5 hover:border-emerald-500/30 transition-all group flex flex-col h-full relative overflow-hidden">
      {article.isVideo && (
        <div className="absolute top-0 right-0 p-3">
          <div className="w-6 h-6 bg-red-600 rounded-full flex items-center justify-center text-white shadow-lg shadow-red-600/30">
            <svg className="w-3 h-3 fill-current" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
        </div>
      )}
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded">
          {article.category}
        </span>
        <span className="text-[10px] text-slate-400 font-medium">{article.timeAgo || 'Recent'}</span>
      </div>
      <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2 leading-tight group-hover:text-emerald-500 transition-colors">
        {article.title}
      </h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 line-clamp-3 flex-1 leading-relaxed">
        {article.summary}
      </p>
      <div className="flex items-center justify-between pt-4 border-t border-black/5 dark:border-white/5">
        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-600 truncate max-w-[120px]">
          {article.source}
        </span>
        <div className="flex items-center gap-1">
          <ShareButton 
            title={article.title} 
            text={article.summary} 
            url={article.url}
            variant="slate"
            className="!p-1.5 opacity-0 group-hover:opacity-100 transition-opacity"
          />
          <a 
            href={article.url} 
            target="_blank" 
            rel="noopener noreferrer"
            className={`p-1.5 rounded-lg transition-colors shadow-lg ${
              article.isVideo 
                ? 'bg-red-600 hover:bg-red-500 text-white shadow-red-600/20' 
                : 'bg-emerald-500 hover:bg-emerald-400 text-white shadow-emerald-500/20'
            }`}
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </a>
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <LiveScoreTicker />

      {view === 'veo' ? (
        <VeoStudio />
      ) : view === 'storyboard' ? (
        <StoryboardCreator />
      ) : view === 'ai-analyst' ? (
        <AiAnalyst />
      ) : isSearching && !results && !highlights ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] text-center">
          <div className="w-16 h-16 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mb-6"></div>
          <h3 className="text-xl font-bold mb-2">Fetching Live Sports Data</h3>
          <p className="text-slate-500">Scanning global sources for the latest updates...</p>
        </div>
      ) : (
        <>
          {view === 'home' && highlights && (
            <ContentCard 
              title="Today's Global Highlights" 
              text={highlights.text} 
              sources={highlights.sources} 
              badge={hasFavorites ? (
                <span className="flex items-center gap-1.5 px-3 py-1 bg-yellow-500/10 border border-yellow-500/20 rounded-full text-yellow-600 dark:text-yellow-500 text-[10px] font-bold uppercase tracking-wider">
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.921-.755 1.688-1.54 1.118l-3.976-2.888a1 1 0 00-1.175 0l-3.976 2.888c-.784.57-1.838-.197-1.539-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                  </svg>
                  Personalized
                </span>
              ) : null}
            />
          )}

          {view === 'home' && newsFeed.length > 0 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-6 duration-700">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-1.5 h-6 bg-emerald-500 rounded-full"></div>
                  <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">Latest Sports News</h2>
                </div>
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-100 dark:bg-slate-900 px-3 py-1 rounded-full border border-black/5 dark:border-white/5">
                  Real-time Feed
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {newsFeed.map((article, idx) => (
                  <NewsFeedItem key={idx} article={article} />
                ))}
              </div>
            </div>
          )}

          {view === 'competition' && competition && (
            <div className="space-y-8">
              {results && (
                <ContentCard 
                  title={`${competition.icon} ${competition.name} - Latest Updates`} 
                  text={results.text} 
                  sources={results.sources} 
                />
              )}
              
              {standings && (
                <ContentCard 
                  title="Current Standings" 
                  text={standings.text} 
                  sources={standings.sources}
                  accentColor="indigo"
                />
              )}
            </div>
          )}

          {view === 'search' && results && (
            <ContentCard 
              title="Search Results" 
              text={results.text} 
              sources={results.sources} 
            />
          )}

          {!isSearching && !highlights && !results && newsFeed.length === 0 && (
            <div className="text-center py-20">
              <div className="text-6xl mb-6">🏁</div>
              <h2 className="text-3xl font-bold mb-2">Welcome to SportCenter</h2>
              <p className="text-slate-500">Search for any team or competition to get live grounding results.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default MainDashboard;
