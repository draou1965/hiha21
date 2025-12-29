
import React from 'react';
import { Competition } from '../types';

export const COMPETITIONS: Competition[] = [
  { id: 'pl', name: 'Premier League', category: 'Football', icon: '⚽' },
  { id: 'll', name: 'La Liga', category: 'Football', icon: '⚽' },
  { id: 'ucl', name: 'Champions League', category: 'Football', icon: '🏆' },
  { id: 'nba', name: 'NBA', category: 'Basketball', icon: '🏀' },
  { id: 'f1', name: 'Formula 1', category: 'Racing', icon: '🏎️' },
  { id: 'atp', name: 'ATP Tour', category: 'Tennis', icon: '🎾' },
];

interface SidebarProps {
  onSelect: (comp: Competition) => void;
  onVeoSelect: () => void;
  onStoryboardSelect: () => void;
  onAnalystSelect: () => void;
  activeCompId?: string;
  selectedCompId?: string;
  favorites: string[];
  onToggleFavorite: (id: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  onSelect, 
  onVeoSelect, 
  onStoryboardSelect,
  onAnalystSelect,
  activeCompId, 
  selectedCompId,
  favorites, 
  onToggleFavorite 
}) => {
  return (
    <div className="w-64 border-r border-black/5 dark:border-white/5 flex flex-col glass hidden md:flex">
      <div className="p-6">
        <h2 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] mb-4">Competitions</h2>
        <div className="space-y-1">
          {COMPETITIONS.map((comp) => (
            <div key={comp.id} className="group flex items-center gap-1">
              <button
                onClick={() => onSelect(comp)}
                className={`flex-1 flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                  activeCompId === 'competition' && selectedCompId === comp.id
                    ? 'bg-emerald-600/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shadow-lg shadow-emerald-900/10' 
                    : 'text-slate-600 dark:text-slate-400 hover:bg-black/5 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <span className="text-xl">{comp.icon}</span>
                <div className="text-left">
                  <div className="text-sm font-bold leading-tight">{comp.name}</div>
                  <div className="text-[10px] opacity-60 uppercase tracking-wider">{comp.category}</div>
                </div>
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFavorite(comp.id);
                }}
                className={`p-2 rounded-lg transition-colors ${
                  favorites.includes(comp.id) 
                    ? 'text-yellow-500' 
                    : 'text-slate-300 dark:text-slate-700 hover:text-slate-400 opacity-0 group-hover:opacity-100'
                }`}
                title={favorites.includes(comp.id) ? "Remove from favorites" : "Add to favorites"}
              >
                <svg className="w-4 h-4" fill={favorites.includes(comp.id) ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.921-.755 1.688-1.54 1.118l-3.976-2.888a1 1 0 00-1.175 0l-3.976 2.888c-.784.57-1.838-.197-1.539-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                </svg>
              </button>
            </div>
          ))}
        </div>

        <div className="mt-8">
          <h2 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] mb-4">Creative Tools</h2>
          <div className="space-y-2">
            <button
              onClick={onAnalystSelect}
              className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all ${
                activeCompId === 'ai-analyst' 
                  ? 'bg-emerald-600/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shadow-lg shadow-emerald-900/10' 
                  : 'bg-emerald-500/5 text-emerald-600/80 dark:text-emerald-300/80 border border-emerald-500/10 hover:bg-emerald-500/10 hover:text-emerald-600 dark:hover:text-emerald-200'
              }`}
            >
              <span className="text-xl">🎙️</span>
              <div className="text-left">
                <div className="text-sm font-bold leading-tight italic">Live Analyst</div>
                <div className="text-[10px] opacity-60 uppercase tracking-wider">Voice Assistance</div>
              </div>
            </button>

            <button
              onClick={onVeoSelect}
              className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all ${
                activeCompId === 'veo' 
                  ? 'bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 shadow-lg shadow-indigo-900/10' 
                  : 'bg-indigo-500/5 text-indigo-500/80 dark:text-indigo-300/80 border border-indigo-500/10 hover:bg-indigo-500/10 hover:text-indigo-600 dark:hover:text-indigo-200'
              }`}
            >
              <span className="text-xl">🎬</span>
              <div className="text-left">
                <div className="text-sm font-bold leading-tight italic">Veo Studio</div>
                <div className="text-[10px] opacity-60 uppercase tracking-wider">Animate Highlight</div>
              </div>
            </button>

            <button
              onClick={onStoryboardSelect}
              className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all ${
                activeCompId === 'storyboard' 
                  ? 'bg-amber-600/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shadow-lg shadow-amber-900/10' 
                  : 'bg-amber-500/5 text-amber-600/80 dark:text-amber-300/80 border border-amber-500/10 hover:bg-amber-500/10 hover:text-amber-600 dark:hover:text-amber-200'
              }`}
            >
              <span className="text-xl">🎨</span>
              <div className="text-left">
                <div className="text-sm font-bold leading-tight italic">Storyboard</div>
                <div className="text-[10px] opacity-60 uppercase tracking-wider">Script to Viz</div>
              </div>
            </button>
          </div>
        </div>
      </div>

      <div className="mt-auto p-6 border-t border-black/5 dark:border-white/5">
        <div className="bg-slate-100 dark:bg-slate-900/50 rounded-2xl p-4 border border-black/5 dark:border-white/5">
          <p className="text-[10px] text-slate-500 leading-relaxed">
            Data provided by <span className="text-emerald-500">Gemini Search</span>. AI Animation powered by <span className="text-indigo-400">Veo 3.1</span>.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
