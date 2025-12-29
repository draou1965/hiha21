
import React, { useState, useEffect, useRef } from 'react';
import { querySportsInfo, fetchTodayHighlights, fetchCompetitionStandings, fetchLatestSportsNews } from './services/geminiService';
import { Competition, GroundingSource, NewsArticle, AppView } from './types';
import Sidebar, { COMPETITIONS } from './components/Sidebar';
import MainDashboard from './components/MainDashboard';
import SearchBar from './components/SearchBar';

const App: React.FC = () => {
  const [activeView, setActiveView] = useState<AppView>('home');
  const [selectedCompetition, setSelectedCompetition] = useState<Competition | null>(null);
  const [searchResults, setSearchResults] = useState<{ text: string, sources: GroundingSource[] } | null>(null);
  const [standings, setStandings] = useState<{ text: string, sources: GroundingSource[] } | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [highlights, setHighlights] = useState<{ text: string, sources: GroundingSource[] } | null>(null);
  const [newsFeed, setNewsFeed] = useState<NewsArticle[]>([]);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('sportcenter_theme');
    return saved ? saved === 'dark' : true;
  });
  const [favorites, setFavorites] = useState<string[]>(() => {
    const saved = localStorage.getItem('sportcenter_favorites');
    return saved ? JSON.parse(saved) : [];
  });
  
  const mainRef = useRef<HTMLDivElement>(null);

  // Sync theme with document and localStorage
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.add('light');
      root.classList.remove('dark');
    }
    localStorage.setItem('sportcenter_theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  useEffect(() => {
    localStorage.setItem('sportcenter_favorites', JSON.stringify(favorites));
    if (activeView === 'home') {
      loadContent();
    }
  }, [favorites]);

  useEffect(() => {
    loadContent();
  }, []);

  useEffect(() => {
    const mainElement = mainRef.current;
    if (!mainElement) return;

    const handleScroll = () => {
      if (mainElement.scrollTop > 400) {
        setShowScrollTop(true);
      } else {
        setShowScrollTop(false);
      }
    };

    mainElement.addEventListener('scroll', handleScroll);
    return () => mainElement.removeEventListener('scroll', handleScroll);
  }, []);

  const loadContent = async () => {
    setIsSearching(true);
    try {
      const favoriteNames = COMPETITIONS
        .filter(c => favorites.includes(c.id))
        .map(c => c.name);
      
      const [highlightsData, newsData] = await Promise.all([
        fetchTodayHighlights(favoriteNames),
        fetchLatestSportsNews(favoriteNames)
      ]);
      
      setHighlights(highlightsData);
      setNewsFeed(newsData);
    } catch (error) {
      console.error("Error loading home content:", error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearch = async (query: string) => {
    setIsSearching(true);
    setActiveView('search');
    try {
      const result = await querySportsInfo(query);
      setSearchResults(result);
    } catch (error) {
      console.error("Search error:", error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectCompetition = async (comp: Competition) => {
    setSelectedCompetition(comp);
    setActiveView('competition');
    setIsSearching(true);
    setStandings(null);
    try {
      const [result, standingsData] = await Promise.all([
        querySportsInfo(`Show top news and recent scores for ${comp.name} ${comp.category}.`),
        fetchCompetitionStandings(comp.name)
      ]);
      setSearchResults(result);
      setStandings(standingsData);
    } catch (error) {
      console.error("Competition error:", error);
    } finally {
      setIsSearching(false);
    }
  };

  const toggleFavorite = (id: string) => {
    setFavorites(prev => 
      prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id]
    );
  };

  const scrollToTop = () => {
    mainRef.current?.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  };

  return (
    <div className="flex h-screen bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 overflow-hidden relative">
      <Sidebar 
        onSelect={handleSelectCompetition} 
        onVeoSelect={() => setActiveView('veo')}
        onStoryboardSelect={() => setActiveView('storyboard')}
        onAnalystSelect={() => setActiveView('ai-analyst')}
        activeCompId={activeView}
        selectedCompId={selectedCompetition?.id}
        favorites={favorites}
        onToggleFavorite={toggleFavorite}
      />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 border-b border-black/5 dark:border-white/5 flex items-center justify-between px-6 glass sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setActiveView('home')}
              className="flex items-center gap-2 group"
            >
              <div className="w-8 h-8 sport-gradient rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-emerald-500/20">S</div>
              <h1 className="text-xl font-extrabold tracking-tight group-hover:text-emerald-400 transition-colors">Sport<span className="text-emerald-500">Center</span></h1>
            </button>
          </div>
          
          <div className="flex-1 max-w-2xl px-8">
            <SearchBar onSearch={handleSearch} isLoading={isSearching} />
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsDark(!isDark)}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:text-emerald-500 transition-colors"
              title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {isDark ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
            </button>
            <div className="flex items-center gap-2 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full hidden sm:flex">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-widest">Live</span>
            </div>
          </div>
        </header>

        <main ref={mainRef} className="flex-1 overflow-y-auto p-6 scroll-smooth bg-slate-50/50 dark:bg-slate-950/50">
          <MainDashboard 
            view={activeView}
            isSearching={isSearching}
            highlights={highlights}
            newsFeed={newsFeed}
            results={searchResults}
            standings={standings}
            competition={selectedCompetition}
            hasFavorites={favorites.length > 0}
          />
        </main>

        <button
          onClick={scrollToTop}
          className={`fixed bottom-8 right-8 p-3 rounded-full bg-emerald-600 text-white shadow-2xl shadow-emerald-500/40 hover:bg-emerald-500 hover:scale-110 transition-all duration-300 z-50 ${
            showScrollTop ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10 pointer-events-none'
          }`}
          aria-label="Scroll to top"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 10l7-7m0 0l7 7m-7-7v18" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default App;
