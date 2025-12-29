
import React, { useState } from 'react';
import { generateVeoVideo } from '../services/geminiService';
import ShareButton from './ShareButton';

const VeoStudio: React.FC = () => {
  const [prompt, setPrompt] = useState('Epic cinematic sports highlight, slow motion camera pan, dramatic lighting');
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16' | '1:1' | '21:9'>('16:9');
  const [isGenerating, setIsGenerating] = useState(false);
  const [status, setStatus] = useState('');
  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageBase64(reader.result as string);
        setVideoUrl(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerate = async () => {
    if (!imageBase64) return;
    
    // Mandatory key check for Veo models.
    // @ts-ignore
    const hasKey = await window.aistudio.hasSelectedApiKey();
    if (!hasKey) {
      // @ts-ignore
      await window.aistudio.openSelectKey();
      // Assume selection successful as per instructions and proceed to call API
    }

    setIsGenerating(true);
    setVideoUrl(null);
    try {
      const pureBase64 = imageBase64.split(',')[1];
      const url = await generateVeoVideo(prompt, pureBase64, aspectRatio, setStatus);
      setVideoUrl(url);
    } catch (error: any) {
      console.error(error);
      // If the request fails with "Requested entity was not found.", prompt the user to select a key again.
      if (error?.message?.includes("Requested entity was not found")) {
        // @ts-ignore
        await window.aistudio.openSelectKey();
      }
      alert("Generation failed. Please ensure you have selected a valid paid API key (see ai.google.dev/gemini-api/docs/billing) and try again.");
    } finally {
      setIsGenerating(false);
      setStatus('');
    }
  };

  const ratioOptions = [
    { value: '16:9', label: 'Landscape', sub: '16:9' },
    { value: '9:16', label: 'Portrait', sub: '9:16' },
    { value: '1:1', label: 'Square', sub: '1:1' },
    { value: '21:9', label: 'Ultrawide', sub: '21:9' },
  ] as const;

  return (
    <div className="glass rounded-3xl p-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-2xl mx-auto border-indigo-500/20 shadow-2xl shadow-indigo-500/5">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-500/10 border border-indigo-500/20 rounded-full text-indigo-400 text-[10px] font-bold uppercase tracking-[0.2em] mb-2">
          AI Animation Engine
        </div>
        <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white">Veo <span className="text-indigo-400">Studio</span></h2>
        <p className="text-slate-500 dark:text-slate-400 text-sm">Transform your static sports photos into cinematic highlights.</p>
      </div>

      <div className="space-y-6">
        <div>
          <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-3">1. Upload Base Photo</label>
          <div className="relative group">
            <input 
              type="file" 
              accept="image/*" 
              onChange={handleImageUpload} 
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            <div className={`aspect-video rounded-2xl border-2 border-dashed flex flex-col items-center justify-center transition-all ${
              imageBase64 ? 'border-indigo-500/50 bg-slate-900/50' : 'border-black/10 dark:border-white/10 bg-slate-100 dark:bg-slate-900/30 hover:border-indigo-500/30'
            }`}>
              {imageBase64 ? (
                <img src={imageBase64} alt="Preview" className="w-full h-full object-cover rounded-2xl opacity-80" />
              ) : (
                <>
                  <svg className="w-10 h-10 text-slate-400 dark:text-slate-600 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span className="text-xs text-slate-500">Drop team photo or match moment here</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-3">2. Animation Instructions</label>
          <textarea 
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe the movement... (e.g. 'The crowd cheers in the background as the player prepares for the shot')"
            className="w-full bg-slate-100 dark:bg-slate-900/80 border border-black/10 dark:border-white/10 rounded-xl p-4 text-sm text-slate-900 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500/30 h-24 resize-none"
          />
        </div>

        <div className="space-y-6">
          <div>
            <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-3">3. Aspect Ratio</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ratioOptions.map(option => (
                <button
                  key={option.value}
                  onClick={() => setAspectRatio(option.value)}
                  className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-xl border transition-all ${
                    aspectRatio === option.value 
                      ? 'bg-indigo-600 text-white border-indigo-500 shadow-lg shadow-indigo-500/20 ring-1 ring-indigo-400' 
                      : 'bg-slate-100 dark:bg-slate-900 border-black/5 dark:border-white/5 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="text-[11px] font-bold leading-none mb-1">{option.label}</span>
                  <span className="text-[9px] opacity-60 font-medium">{option.sub}</span>
                </button>
              ))}
            </div>
          </div>
          
          <button
            onClick={handleGenerate}
            disabled={!imageBase64 || isGenerating}
            className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-600 text-white font-bold rounded-xl shadow-lg shadow-indigo-900/20 transition-all flex items-center justify-center gap-2 group"
          >
            {isGenerating ? (
              <>
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                <span>Processing Highlight...</span>
              </>
            ) : (
              <>
                <svg className="w-5 h-5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>Animate Match Moment</span>
              </>
            )}
          </button>
        </div>
      </div>

      {status && (
        <div className="p-4 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-500/20 rounded-2xl text-center">
          <p className="text-xs text-indigo-600 dark:text-indigo-300 animate-pulse">{status}</p>
        </div>
      )}

      {videoUrl && (
        <div className="space-y-4 pt-4 border-t border-black/5 dark:border-white/5 animate-in zoom-in-95 duration-500">
           <div className="flex items-center justify-between">
             <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
               <span className="w-1.5 h-4 bg-indigo-400 rounded-full"></span>
               Generated Highlight
             </h3>
             <ShareButton 
               title="AI Sports Highlight" 
               text={`Check out this AI-animated highlight: ${prompt}`} 
               variant="indigo" 
             />
           </div>
           <video src={videoUrl} controls autoPlay loop className="w-full rounded-2xl shadow-2xl border border-black/5 dark:border-white/10" />
           <div className="flex justify-between items-center">
             <a 
               href={videoUrl} 
               download="veo-highlight.mp4"
               className="inline-flex items-center gap-2 text-xs text-indigo-500 hover:text-indigo-400 font-bold transition-colors px-1"
             >
               <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
               </svg>
               Download Video
             </a>
             <span className="text-[10px] text-slate-500 font-medium bg-slate-100 dark:bg-slate-900 px-2 py-1 rounded">
               {aspectRatio} Format
             </span>
           </div>
        </div>
      )}
    </div>
  );
};

export default VeoStudio;
