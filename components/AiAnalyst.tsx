
import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, Modality, LiveServerMessage } from '@google/genai';

// Audio Helpers
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

function createBlob(data: Float32Array): any {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    int16[i] = data[i] * 32768;
  }
  return {
    data: encode(new Uint8Array(int16.buffer)),
    mimeType: 'audio/pcm;rate=16000',
  };
}

const ANALYST_TOPICS = [
  { id: 'stats', label: 'Advanced Stats', icon: '📈', prompt: 'Give me a deep dive into the underlying statistics of this season.' },
  { id: 'tactics', label: 'Game Strategy', icon: '🧠', prompt: 'Analyze the tactical evolution of high-pressing systems.' },
  { id: 'history', label: 'Historical Data', icon: '📜', prompt: 'Tell me about the historical significance of this rivalry.' },
  { id: 'prediction', label: 'Predictions', icon: '🔮', prompt: 'What are your predictions for the upcoming playoffs?' },
];

const AiAnalyst: React.FC = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [transcripts, setTranscripts] = useState<{ role: string, text: string, timestamp: number }[]>([]);
  const [currentInput, setCurrentInput] = useState('');
  const [currentOutput, setCurrentOutput] = useState('');
  const [activeExpertise, setActiveExpertise] = useState<string | null>(null);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sessionRef = useRef<any>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcripts, currentInput, currentOutput]);

  const connect = async () => {
    setIsConnecting(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => {
            setIsConnected(true);
            setIsConnecting(false);
            
            const source = audioContextRef.current!.createMediaStreamSource(streamRef.current!);
            const scriptProcessor = audioContextRef.current!.createScriptProcessor(4096, 1, 1);
            
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmBlob = createBlob(inputData);
              sessionPromise.then(session => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };
            
            source.connect(scriptProcessor);
            scriptProcessor.connect(audioContextRef.current!.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            // Audio output processing
            const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio && outputAudioContextRef.current) {
              const ctx = outputAudioContextRef.current;
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
              
              const audioBuffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
              const source = ctx.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(ctx.destination);
              source.addEventListener('ended', () => sourcesRef.current.delete(source));
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += audioBuffer.duration;
              sourcesRef.current.add(source);
            }

            // Transcription handling for the interactive feed
            if (message.serverContent?.inputTranscription) {
              setCurrentInput(prev => prev + message.serverContent!.inputTranscription!.text);
            }
            if (message.serverContent?.outputTranscription) {
              setCurrentOutput(prev => prev + message.serverContent!.outputTranscription!.text);
            }
            
            if (message.serverContent?.turnComplete) {
              setTranscripts(prev => [
                ...prev, 
                { role: 'user', text: currentInput, timestamp: Date.now() },
                { role: 'model', text: currentOutput, timestamp: Date.now() }
              ].slice(-20)); // Keep last 20 messages for performance
              setCurrentInput('');
              setCurrentOutput('');
            }

            if (message.serverContent?.interrupted) {
              sourcesRef.current.forEach(s => s.stop());
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
              setCurrentOutput(prev => prev + " [Interrupted]");
            }
          },
          onerror: (e) => console.error("Live API Error:", e),
          onclose: () => {
            setIsConnected(false);
            setIsConnecting(false);
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Charon' } }
          },
          systemInstruction: `You are an elite Sports Analyst and Strategy Coach for SportCenter Live. 
          Your goal is to provide deep, interactive analysis. 
          1. PERSONA: Energetic, authoritative, yet conversational like a professional broadcaster.
          2. INTERACTION: Always encourage follow-up questions. After providing an answer, suggest two specific follow-up directions (e.g., 'Do you want to know how this affects the league standings or the historical context of the player?').
          3. EXPERTISE: You excel at technical game strategy, obscure historical facts, and advanced statistical breakdowns.
          4. STYLE: Use sports terminology correctly but explain complex concepts if they seem difficult. Keep your answers focused and high-energy.`,
          inputAudioTranscription: {},
          outputAudioTranscription: {}
        }
      });

      sessionRef.current = await sessionPromise;
    } catch (error) {
      console.error("Connection failed:", error);
      setIsConnecting(false);
      alert("Could not connect to AI Analyst. Check microphone permissions.");
    }
  };

  const disconnect = () => {
    sessionRef.current?.close();
    streamRef.current?.getTracks().forEach(t => t.stop());
    setIsConnected(false);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <div className="glass rounded-3xl p-8 bg-white dark:bg-slate-900/80 border-t-2 border-emerald-500/20 shadow-2xl relative overflow-hidden transition-all duration-700">
        {/* Animated background element for "Live" feeling */}
        <div className={`absolute -top-32 -right-32 w-80 h-80 rounded-full blur-[100px] opacity-10 transition-all duration-1000 ${isConnected ? 'bg-emerald-500 scale-125' : 'bg-slate-500'}`} />
        <div className={`absolute -bottom-32 -left-32 w-80 h-80 rounded-full blur-[100px] opacity-10 transition-all duration-1000 ${isConnected ? 'bg-indigo-500 animate-pulse' : 'bg-slate-500'}`} />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8 relative z-10">
          <div className="flex items-center gap-5">
            <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-white text-3xl shadow-2xl transition-all duration-500 border border-white/10 ${
              isConnected ? 'bg-emerald-500 shadow-emerald-500/20 rotate-0 scale-110' : 'bg-slate-700 rotate-6 grayscale opacity-60'
            }`}>
              {isConnected ? '🎙️' : '📡'}
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">Broadcast <span className="text-emerald-500">Center</span></h2>
                {isConnected && (
                  <span className="px-2 py-0.5 bg-red-500 text-[9px] text-white font-black uppercase rounded-md animate-pulse tracking-tighter shadow-lg shadow-red-500/20">On Air</span>
                )}
              </div>
              <p className="text-[10px] text-slate-500 uppercase tracking-[0.2em] font-black">Interactive AI Sports Analyst</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isConnected && (
               <div className="hidden sm:flex items-center gap-4 mr-4 px-4 py-2 bg-slate-100 dark:bg-slate-950/50 rounded-2xl border border-black/5 dark:border-white/5">
                 <div className="flex gap-1.5 h-4 items-center">
                    {[...Array(6)].map((_, i) => (
                      <div 
                        key={i} 
                        className={`w-1 bg-emerald-500 rounded-full ${isConnected ? 'animate-bounce' : ''}`} 
                        style={{ height: isConnected ? `${Math.random() * 100}%` : '4px', animationDelay: `${i * 0.15}s` }} 
                      />
                    ))}
                 </div>
                 <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Signal Locked</span>
               </div>
            )}
            
            <button
              onClick={isConnected ? disconnect : connect}
              disabled={isConnecting}
              className={`px-8 py-3.5 rounded-2xl font-black text-xs uppercase tracking-[0.2em] transition-all flex items-center gap-3 shadow-xl ${
                isConnected 
                  ? 'bg-red-500 text-white hover:bg-red-600 shadow-red-500/20' 
                  : 'bg-emerald-600 text-white hover:bg-emerald-500 shadow-emerald-500/20 hover:scale-105 active:scale-95'
              }`}
            >
              {isConnecting ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : isConnected ? (
                <>End Session</>
              ) : (
                <>Enter Studio</>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Main Conversation Feed */}
          <div className="lg:col-span-3 space-y-4">
            <div className="bg-slate-50 dark:bg-slate-950/40 rounded-3xl border border-black/5 dark:border-white/10 h-[450px] flex flex-col relative group transition-all">
              {!isConnected && !isConnecting && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-12 gap-5 z-20">
                  <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center text-5xl">🎤</div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-bold text-slate-800 dark:text-white">Ready for Analysis?</h3>
                    <p className="text-sm text-slate-500 max-w-xs mx-auto leading-relaxed italic">
                      "Speak naturally to ask about game strategy, advanced statistics, or historical match-ups."
                    </p>
                  </div>
                </div>
              )}

              <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
                {transcripts.map((t, i) => (
                  <div key={i} className={`flex flex-col ${t.role === 'user' ? 'items-end' : 'items-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
                    <div className={`max-w-[85%] px-5 py-3.5 rounded-2xl text-sm ${
                      t.role === 'user' 
                        ? 'bg-emerald-500 text-white rounded-tr-none shadow-xl shadow-emerald-500/10' 
                        : 'bg-white dark:bg-slate-900 border border-black/5 dark:border-white/10 rounded-tl-none shadow-sm'
                    }`}>
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className={`text-[9px] font-black uppercase tracking-widest ${t.role === 'user' ? 'text-white/70' : 'text-emerald-500'}`}>
                          {t.role === 'user' ? 'Fan Query' : 'Analyst Insight'}
                        </span>
                        <span className="text-[8px] opacity-40 font-bold">{new Date(t.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <p className="leading-relaxed font-medium">{t.text}</p>
                    </div>
                  </div>
                ))}

                {currentInput && (
                  <div className="flex flex-col items-end">
                    <div className="max-w-[85%] px-5 py-3.5 rounded-2xl text-sm bg-emerald-500/5 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 italic animate-pulse rounded-tr-none">
                      <span className="text-[9px] font-black uppercase tracking-widest mb-1 block opacity-60">Receiving...</span>
                      {currentInput}
                    </div>
                  </div>
                )}

                {currentOutput && (
                  <div className="flex flex-col items-start">
                    <div className="max-w-[85%] px-5 py-3.5 rounded-2xl text-sm bg-indigo-500/5 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 italic rounded-tl-none">
                      <div className="flex items-center gap-2 mb-1">
                         <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-ping" />
                         <span className="text-[9px] font-black uppercase tracking-widest block opacity-60">Analyst Processing...</span>
                      </div>
                      {currentOutput}
                    </div>
                  </div>
                )}
                <div ref={transcriptEndRef} />
              </div>

              {isConnected && (
                <div className="p-4 bg-emerald-500/5 border-t border-black/5 dark:border-white/5 flex items-center justify-between backdrop-blur-md rounded-b-3xl">
                  <div className="flex items-center gap-4">
                    <div className="flex gap-1 items-end h-6 px-2">
                      {[...Array(12)].map((_, i) => (
                        <div 
                          key={i} 
                          className="w-1 bg-emerald-500 rounded-full transition-all duration-75" 
                          style={{ height: `${Math.random() * 100}%` }} 
                        />
                      ))}
                    </div>
                    <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">Studio Microphone Active</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse shadow-lg shadow-emerald-500/50" />
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Listening...</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Side Panel - Suggestions & Topics */}
          <div className="space-y-6">
            <div className="bg-slate-100 dark:bg-slate-900/50 p-6 rounded-3xl border border-black/5 dark:border-white/10">
              <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500 mb-6">Expertise Focus</h4>
              <div className="space-y-3">
                {ANALYST_TOPICS.map((topic) => (
                  <button
                    key={topic.id}
                    onClick={() => setActiveExpertise(topic.id)}
                    className={`w-full group text-left p-4 rounded-2xl transition-all border ${
                      activeExpertise === topic.id 
                        ? 'bg-emerald-600 border-emerald-500 text-white shadow-xl shadow-emerald-900/20' 
                        : 'bg-white dark:bg-slate-900 border-black/5 dark:border-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-xl group-hover:scale-110 transition-transform">{topic.icon}</span>
                      <span className="text-xs font-bold">{topic.label}</span>
                    </div>
                    <p className={`text-[10px] leading-relaxed ${activeExpertise === topic.id ? 'text-white/70' : 'text-slate-500'}`}>
                      {topic.prompt}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-emerald-500/5 p-6 rounded-3xl border border-emerald-500/10 space-y-4">
              <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">Interaction Tip</h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed italic">
                "Our analyst is trained to dive deeper. Try saying <strong>'Tell me more about the strategy'</strong> or <strong>'Compare this with the 1990s'</strong> to see it in action."
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in slide-in-from-bottom-8 duration-700 delay-200">
        <div className="glass p-7 rounded-[2rem] bg-white dark:bg-slate-900/50 border border-black/5 dark:border-white/5 group hover:border-emerald-500/30 transition-all">
          <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform">📊</div>
          <h4 className="text-xs font-black uppercase tracking-[0.15em] mb-2">Technical Breakdown</h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">The AI models game flow in real-time to explain complex coaching decisions and tactical pivots.</p>
        </div>
        <div className="glass p-7 rounded-[2rem] bg-white dark:bg-slate-900/50 border border-black/5 dark:border-white/5 group hover:border-emerald-500/30 transition-all">
          <div className="w-12 h-12 bg-indigo-500/10 rounded-2xl flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform">🕰️</div>
          <h4 className="text-xs font-black uppercase tracking-[0.15em] mb-2">Heritage Context</h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">Access a massive library of sports history to compare today's stars with legends of the past.</p>
        </div>
        <div className="glass p-7 rounded-[2rem] bg-white dark:bg-slate-900/50 border border-black/5 dark:border-white/5 group hover:border-emerald-500/30 transition-all">
          <div className="w-12 h-12 bg-amber-500/10 rounded-2xl flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform">📈</div>
          <h4 className="text-xs font-black uppercase tracking-[0.15em] mb-2">Advanced Analytics</h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">Moving beyond the scoreboard with expected goals (xG), player efficiency ratings, and heatmaps.</p>
        </div>
      </div>
    </div>
  );
};

export default AiAnalyst;
