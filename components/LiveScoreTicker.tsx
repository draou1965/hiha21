
import React, { useState, useEffect } from 'react';
import { fetchLiveScores, fetchMatchDetails } from '../services/geminiService';
import { MatchDetails, GroundingSource, MatchStats } from '../types';
import ShareButton from './ShareButton';

interface ScoreItem {
  homeTeam: string;
  awayTeam: string;
  score: string;
  period?: string;
  homeLogo?: string;
  awayLogo?: string;
  isSignificant: boolean;
}

const LiveScoreTicker: React.FC = () => {
  const [scores, setScores] = useState<ScoreItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedMatch, setSelectedMatch] = useState<string | null>(null);
  const [matchDetails, setMatchDetails] = useState<MatchDetails | null>(null);
  const [isDetailsLoading, setIsDetailsLoading] = useState(false);

  const loadScores = async () => {
    setIsLoading(true);
    try {
      const data = await fetchLiveScores();
      setScores(data || []);
    } catch (error) {
      console.error("Failed to load live scores", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMatchClick = async (item: ScoreItem) => {
    const matchText = `${item.homeTeam} vs ${item.awayTeam}`;
    setSelectedMatch(matchText);
    setIsDetailsLoading(true);
    setMatchDetails(null);
    try {
      const details = await fetchMatchDetails(matchText);
      setMatchDetails(details);
    } catch (error) {
      console.error("Failed to load match details", error);
    } finally {
      setIsDetailsLoading(false);
    }
  };

  useEffect(() => {
    loadScores();
    const interval = setInterval(loadScores, 120000);
    return () => clearInterval(interval);
  }, []);

  const parseStat = (statStr: string) => {
    if (!statStr) return { home: 0, away: 0, rawHome: "0", rawAway: "0" };
    const parts = statStr.split('-').map(p => p.trim());
    if (parts.length === 2) {
      const homeVal = parseInt(parts[0].replace(/[^0-9]/g, '')) || 0;
      const awayVal = parseInt(parts[1].replace(/[^0-9]/g, '')) || 0;
      return { home: homeVal, away: awayVal, rawHome: parts[0], rawAway: parts[1] };
    }
    return { home: 0, away: 0, rawHome: "0", rawAway: "0" };
  };

  const StatBar = ({ label, statStr }: { label: string, statStr: string }) => {
    const { home, away, rawHome, rawAway } = parseStat(statStr);
    const total = home + away || 1;
    const homePercent = (home / total) * 100;
    
    return (
      <div className="space-y-2">
        <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
          <span>{rawHome}</span>
          <span className="text-slate-600 dark:text-slate-300">{label}</span>
          <span>{rawAway}</span>
        </div>
        <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-900 rounded-full flex overflow-hidden border border-black/5 dark:border-white/5">
          <div 
            className="h-full bg-emerald-500 transition-all duration-1000 ease-out" 
            style={{ width: `${homePercent}%` }}
          />
          <div className="w-0.5 h-full bg-white dark:bg-slate-800" />
          <div 
            className="h-full bg-indigo-500 transition-all duration-1000 ease-out" 
            style={{ width: `${100 - homePercent}%` }}
          />
        </div>
      </div>
    );
  };

  if (isLoading && scores.length === 0) {
    return (
      <div className="w-full bg-slate-100 dark:bg-slate-900/50 border border-black/5 dark:border-white/5 rounded-2xl h-12 flex items-center px-4 overflow-hidden animate-pulse">
        <div className="w-2 h-2 bg-slate-300 dark:bg-slate-700 rounded-full mr-3"></div>
        <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-48"></div>
      </div>
    );
  }

  const renderScoreItem = (item: ScoreItem, index: number, isDuplicate: boolean = false) => (
    <button 
      key={`${isDuplicate ? 'dup-' : ''}${index}`} 
      onClick={() => handleMatchClick(item)}
      className={`inline-flex items-center px-6 border-r border-black/5 dark:border-white/10 last:border-0 h-full transition-all text-left outline-none gap-4 ${
        item.isSignificant ? 'bg-emerald-500/5 dark:bg-emerald-500/10' : 'hover:bg-slate-200/50 dark:hover:bg-white/5'
      }`}
    >
      <div className="flex items-center gap-2">
        {item.homeLogo && (
          <img src={item.homeLogo} alt={item.homeTeam} className="w-5 h-5 object-contain rounded-sm" onError={(e) => (e.currentTarget.style.display = 'none')} />
        )}
        <span className={`text-sm font-medium transition-colors whitespace-nowrap ${
          item.isSignificant ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-slate-600 dark:text-slate-300'
        }`}>
          {item.homeTeam}
        </span>
      </div>

      <span className="text-sm font-black text-slate-800 dark:text-white px-2 py-0.5 bg-black/5 dark:bg-white/5 rounded">
        {item.score}
      </span>

      <div className="flex items-center gap-2">
        <span className={`text-sm font-medium transition-colors whitespace-nowrap ${
          item.isSignificant ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-slate-600 dark:text-slate-300'
        }`}>
          {item.awayTeam}
        </span>
        {item.awayLogo && (
          <img src={item.awayLogo} alt={item.awayTeam} className="w-5 h-5 object-contain rounded-sm" onError={(e) => (e.currentTarget.style.display = 'none')} />
        )}
      </div>

      {item.isSignificant && (
        <span className="text-[10px] bg-emerald-500 text-white dark:text-slate-950 px-1.5 py-0.5 rounded font-black uppercase tracking-tighter shadow-sm shadow-emerald-500/50">
          HOT
        </span>
      )}
    </button>
  );

  return (
    <>
      <div className="w-full bg-slate-100 dark:bg-slate-900/50 border border-black/5 dark:border-white/5 rounded-2xl overflow-hidden relative group h-12 shadow-sm dark:shadow-none">
        <div className="absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r from-slate-100 dark:from-slate-950 to-transparent z-10 flex items-center px-4 pointer-events-none">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
            <span className="text-[10px] font-bold text-slate-800 dark:text-white uppercase tracking-wider">Live</span>
          </div>
        </div>

        <div className="flex whitespace-nowrap h-full animate-marquee hover:pause">
          {scores.length > 0 ? (
            <>
              {scores.map((item, i) => renderScoreItem(item, i))}
              {scores.map((item, i) => renderScoreItem(item, i, true))}
            </>
          ) : (
            <div className="flex items-center h-full px-24">
              <span className="text-xs text-slate-400 italic">Tracking live events...</span>
            </div>
          )}
        </div>

        <div className="absolute right-0 top-0 bottom-0 w-16 bg-gradient-to-l from-slate-100/80 dark:from-slate-950/80 to-transparent z-10 flex items-center justify-end px-2 pointer-events-none group-hover:pointer-events-auto">
          <button 
            onClick={loadScores}
            className="p-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg text-slate-400 transition-all opacity-0 group-hover:opacity-100 shadow-lg border border-black/5 dark:border-white/5 pointer-events-auto"
            title="Refresh Scores"
          >
            <svg className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>
      </div>

      {/* Match Detail Modal */}
      {selectedMatch && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div 
            className="glass w-full max-w-2xl max-h-[85vh] rounded-3xl overflow-hidden flex flex-col shadow-2xl border border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-6 border-b border-white/5 flex items-center justify-between sport-gradient">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center text-white text-xl overflow-hidden">
                   {matchDetails?.homeLogo ? (
                     <img src={matchDetails.homeLogo} className="w-full h-full object-contain p-1" />
                   ) : '⚽'}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white leading-none mb-1">{selectedMatch}</h3>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-emerald-300 rounded-full animate-pulse"></span>
                    <span className="text-[10px] font-bold text-white/80 uppercase tracking-widest">Match Analysis</span>
                  </div>
                </div>
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center text-white text-xl overflow-hidden">
                   {matchDetails?.awayLogo ? (
                     <img src={matchDetails.awayLogo} className="w-full h-full object-contain p-1" />
                   ) : '⚽'}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <ShareButton 
                  title={`Match Update: ${selectedMatch}`} 
                  text={matchDetails?.summary.substring(0, 100) || selectedMatch} 
                  variant="slate"
                  className="!text-white hover:!bg-white/10"
                />
                <button 
                  onClick={() => setSelectedMatch(null)}
                  className="p-2 hover:bg-white/10 rounded-full text-white transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto p-6 scroll-smooth bg-white dark:bg-slate-950">
              {isDetailsLoading ? (
                <div className="flex flex-col items-center justify-center h-64 text-center gap-4">
                  <div className="w-12 h-12 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin"></div>
                  <div className="space-y-1">
                    <h4 className="font-bold text-slate-800 dark:text-white">Analyzing match data...</h4>
                    <p className="text-xs text-slate-500">Gathering logos, lineups, stats, and key moments via Gemini Search.</p>
                  </div>
                </div>
              ) : matchDetails ? (
                <div className="animate-in slide-in-from-bottom-2 duration-400 space-y-8">
                  {/* Summary */}
                  <div>
                    <h4 className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-3">Live Summary</h4>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium bg-slate-50 dark:bg-slate-900/50 p-4 rounded-2xl border border-black/5 dark:border-white/5">
                      {matchDetails.summary}
                    </p>
                  </div>

                  {/* Visual Stats Section */}
                  <div>
                    <h4 className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-6">Match Statistics</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 px-2">
                      <StatBar label="Possession" statStr={matchDetails.stats.possession} />
                      <StatBar label="Shots on Target" statStr={matchDetails.stats.shotsOnTarget} />
                      <StatBar label="Corners" statStr={matchDetails.stats.corners} />
                      <StatBar label="Fouls" statStr={matchDetails.stats.fouls} />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Lineups */}
                    {matchDetails.lineups && (
                      <div className="bg-slate-50 dark:bg-slate-900/50 p-5 rounded-2xl border border-black/5 dark:border-white/5">
                        <h4 className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-3">Lineups</h4>
                        <div className="text-xs text-slate-600 dark:text-slate-400 whitespace-pre-wrap leading-relaxed">
                          {matchDetails.lineups}
                        </div>
                      </div>
                    )}

                    {/* Events */}
                    {matchDetails.events && matchDetails.events.length > 0 && (
                      <div className="bg-slate-50 dark:bg-slate-900/50 p-5 rounded-2xl border border-black/5 dark:border-white/5">
                        <h4 className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-3">Key Events</h4>
                        <div className="space-y-3">
                          {matchDetails.events.map((event, idx) => (
                            <div key={idx} className="flex gap-3 text-xs">
                              <span className="w-1 bg-emerald-500 rounded-full shrink-0" />
                              <span className="text-slate-600 dark:text-slate-300">{event}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Sources */}
                  {matchDetails.sources.length > 0 && (
                    <div className="pt-6 border-t border-black/5 dark:border-white/5">
                      <h4 className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-3">Live Data Sources</h4>
                      <div className="flex flex-wrap gap-2">
                        {matchDetails.sources.map((s, i) => (
                          <a 
                            key={i} 
                            href={s.uri} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-[10px] px-2 py-1 bg-slate-100 dark:bg-slate-900 rounded border border-black/5 dark:border-white/5 text-emerald-600 dark:text-emerald-400 hover:underline"
                          >
                            {s.title || 'Official Source'}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-500 italic">
                  Could not retrieve details for this match.
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 dark:bg-slate-900 border-t border-black/5 dark:border-white/5 flex justify-end">
              <button 
                onClick={() => setSelectedMatch(null)}
                className="px-6 py-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-xl transition-all text-sm"
              >
                Close Details
              </button>
            </div>
          </div>
          
          {/* Backdrop Closer */}
          <div 
            className="absolute inset-0 -z-10" 
            onClick={() => setSelectedMatch(null)}
          />
        </div>
      )}
    </>
  );
};

export default LiveScoreTicker;
