
import React, { useState, useRef } from 'react';
import { analyzeScript, generatePanelImage } from '../services/geminiService';
import { StoryboardPanel } from '../types';

const STORYBOARD_STYLES = [
  { id: 'cinematic', name: 'Cinematic Concept Art', description: 'High-detail digital painting' },
  { id: 'noir', name: 'Film Noir', description: 'Dramatic black & white charcoal' },
  { id: 'anime', name: 'Anime / Manga', description: 'Cell-shaded illustrative style' },
  { id: 'sketch', name: 'Pencil Sketch', description: 'Hand-drawn rough pencil work' },
  { id: 'watercolor', name: 'Soft Watercolor', description: 'Flowy, artistic watercolor paint' },
  { id: 'comic', name: 'Comic Book', description: 'Bold lines and vibrant colors' },
];

const StoryboardCreator: React.FC = () => {
  const [script, setScript] = useState('');
  const [selectedStyle, setSelectedStyle] = useState(STORYBOARD_STYLES[0].name);
  const [panels, setPanels] = useState<StoryboardPanel[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setScript(event.target?.result as string);
      };
      reader.readAsText(file);
    }
  };

  const handleGenerate = async () => {
    if (!script.trim()) return;

    setIsAnalyzing(true);
    setError(null);
    setPanels([]);

    try {
      const result = await analyzeScript(script);
      const sceneData = result.scenes || [];
      
      if (sceneData.length === 0) {
        throw new Error("No scenes identified in the script. Try being more descriptive.");
      }

      // Initialize panels with loading state
      const initialPanels: StoryboardPanel[] = sceneData.map((s: any, idx: number) => ({
        id: `panel-${idx}`,
        sceneDescription: s.description,
        sceneTitle: s.sceneTitle,
        isLoading: true
      }));
      setPanels(initialPanels);

      // Generate images in parallel for better performance
      await Promise.all(
        initialPanels.map(async (panel, idx) => {
          try {
            const imageUrl = await generatePanelImage(panel.sceneDescription, selectedStyle);
            setPanels(prev => prev.map(p => 
              p.id === panel.id ? { ...p, imageUrl, isLoading: false } : p
            ));
          } catch (e) {
            console.error(`Failed to generate image for panel ${idx}`, e);
            setPanels(prev => prev.map(p => 
              p.id === panel.id ? { ...p, isLoading: false } : p
            ));
          }
        })
      );

    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <div className="glass rounded-3xl p-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 bg-white dark:bg-slate-900/80 shadow-2xl shadow-amber-500/5 border border-amber-500/10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-black/5 dark:border-white/5 pb-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-500 rounded-2xl flex items-center justify-center text-white text-2xl shadow-lg shadow-amber-500/20">🎨</div>
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">Storyboard Studio</h2>
              <p className="text-xs text-slate-500 uppercase tracking-widest font-bold">Script-to-Visual Pipeline</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileUpload} 
              className="hidden" 
              accept=".txt" 
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl transition-all border border-black/5 dark:border-white/10 flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              Upload Script (.txt)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em]">1. Scene Narrative / Script</label>
            <textarea
              value={script}
              onChange={(e) => setScript(e.target.value)}
              placeholder="Enter your script here... For example: 'EXT. STADIUM - DAY. The sun beats down on the grass. A lone player stands at the center circle, eyes locked on the goal...'"
              className="w-full h-64 bg-slate-50 dark:bg-slate-950 border border-black/5 dark:border-white/10 rounded-2xl p-6 text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/30 transition-all resize-none shadow-inner"
            />
          </div>

          <div className="space-y-6">
            <div className="space-y-3">
              <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em]">2. Artistic Direction</label>
              <div className="grid grid-cols-1 gap-2">
                {STORYBOARD_STYLES.map(style => (
                  <button
                    key={style.id}
                    onClick={() => setSelectedStyle(style.name)}
                    className={`text-left px-4 py-3 rounded-xl border transition-all ${
                      selectedStyle === style.name 
                        ? 'bg-amber-600 text-white border-amber-500 shadow-lg shadow-amber-500/20' 
                        : 'bg-slate-100 dark:bg-slate-900 border-black/5 dark:border-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="text-xs font-bold">{style.name}</div>
                    <div className={`text-[9px] ${selectedStyle === style.name ? 'text-amber-100' : 'text-slate-400'}`}>{style.description}</div>
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleGenerate}
              disabled={isAnalyzing || !script.trim()}
              className="w-full py-4 bg-amber-600 hover:bg-amber-500 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-600 text-white font-extrabold rounded-2xl shadow-2xl shadow-amber-900/20 transition-all flex items-center justify-center gap-3 group"
            >
              {isAnalyzing ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span>Drafting Sequence...</span>
                </>
              ) : (
                <>
                  <svg className="w-5 h-5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                  <span>Generate Storyboard</span>
                </>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-500 text-sm font-bold flex items-center gap-3">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {error}
          </div>
        )}
      </div>

      {panels.length > 0 && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-6 duration-700">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-3">
              <span className="w-2 h-6 bg-amber-500 rounded-full"></span>
              Scene Sequence
            </h3>
            <div className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest bg-slate-100 dark:bg-slate-900 px-3 py-1 rounded-full border border-black/5 dark:border-white/10">
              Style: {selectedStyle}
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {panels.map((panel, idx) => (
              <div key={panel.id} className="bg-white dark:bg-slate-900/40 border border-black/5 dark:border-white/10 rounded-3xl overflow-hidden flex flex-col group shadow-xl hover:shadow-2xl transition-all hover:border-amber-500/20">
                <div className="aspect-video bg-slate-900 dark:bg-slate-950 relative overflow-hidden">
                  {panel.isLoading ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
                      <div className="w-10 h-10 border-4 border-amber-500/20 border-t-amber-500 rounded-full animate-spin"></div>
                      <span className="text-[10px] text-slate-500 font-black uppercase tracking-[0.2em] animate-pulse">Rendering Scene {idx + 1}...</span>
                    </div>
                  ) : panel.imageUrl ? (
                    <img src={panel.imageUrl} alt={panel.sceneDescription} className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105" />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-slate-700 text-xs italic bg-slate-100 dark:bg-slate-900">
                      Failed to render visual
                    </div>
                  )}
                  <div className="absolute top-4 left-4 px-3 py-1 bg-black/80 backdrop-blur-md rounded-full text-[10px] font-black text-amber-400 uppercase tracking-widest border border-white/10 shadow-lg">
                    Panel {idx + 1}
                  </div>
                </div>
                <div className="p-6 flex-1 flex flex-col bg-white dark:bg-slate-900/60">
                  <h4 className="font-extrabold text-slate-900 dark:text-white mb-2 text-lg">{(panel as any).sceneTitle || `Scene ${idx + 1}`}</h4>
                  <div className="flex-1 space-y-3">
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-black/5 dark:border-white/5 italic">
                      {panel.sceneDescription}
                    </p>
                  </div>
                  <div className="mt-6 flex items-center justify-end">
                    {panel.imageUrl && (
                      <a 
                        href={panel.imageUrl} 
                        download={`panel-${idx+1}.png`}
                        className="p-2 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-xl hover:bg-amber-500 hover:text-white transition-all shadow-sm"
                        title="Download Panel"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {panels.length === 0 && !isAnalyzing && (
        <div className="flex flex-col items-center justify-center py-20 text-center space-y-4 opacity-40">
          <div className="text-6xl">🎬</div>
          <h3 className="text-xl font-bold">Your storyboard will appear here</h3>
          <p className="text-sm max-w-sm">Enter or upload a script to visualize your story scene-by-scene with high-quality AI art.</p>
        </div>
      )}
    </div>
  );
};

export default StoryboardCreator;
