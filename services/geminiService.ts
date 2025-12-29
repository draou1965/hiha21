
import { GoogleGenAI, Type } from "@google/genai";

// Strictly follow initialization guidelines: use named parameter and direct process.env.API_KEY
const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

const isVideoLink = (title: string, uri: string) => {
  const videoKeywords = ['video', 'highlight', 'replay', 'watch', 'youtube', 'vimeo', 'stream'];
  const t = title.toLowerCase();
  const u = uri.toLowerCase();
  return videoKeywords.some(keyword => t.includes(keyword) || u.includes(keyword));
};

export const querySportsInfo = async (query: string) => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `${query} IMPORTANT: If official video highlights or match replays are available on YouTube or official sports portals, please find them.`,
    config: {
      tools: [{ googleSearch: {} }],
    },
  });

  const text = response.text || "No information found.";
  
  // Extract sources from grounding metadata as required for Search Grounding
  const sources: any[] = [];
  const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
  
  if (groundingChunks) {
    groundingChunks.forEach((chunk: any) => {
      if (chunk.web) {
        sources.push({
          title: chunk.web.title,
          uri: chunk.web.uri,
          isVideo: isVideoLink(chunk.web.title || '', chunk.web.uri || '')
        });
      }
    });
  }

  // Remove duplicates
  const uniqueSources = Array.from(new Set(sources.map(s => s.uri)))
    .map(uri => sources.find(s => s.uri === uri));

  return { text, sources: uniqueSources };
};

export const fetchLatestSportsNews = async (favoriteNames: string[] = []): Promise<any[]> => {
  const ai = getAI();
  const prompt = `Find the latest 6-8 major sports news stories from today. ${favoriteNames.length > 0 ? `PRIORITIZE and highlight news about these specific competitions/leagues: ${favoriteNames.join(', ')}.` : ""} Provide a catchy title, a 2-sentence summary, the source publication name, a category (e.g., Football, NBA, F1), and the original URL. Return the data as a JSON array.`;
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              summary: { type: Type.STRING },
              url: { type: Type.STRING },
              source: { type: Type.STRING },
              timeAgo: { type: Type.STRING },
              category: { type: Type.STRING }
            },
            required: ["title", "summary", "url", "source", "category"]
          }
        }
      },
    });

    const news = JSON.parse(response.text || "[]");
    return news.map((item: any) => ({
      ...item,
      isVideo: isVideoLink(item.title || '', item.url || '')
    }));
  } catch (error) {
    console.error("Error fetching sports news:", error);
    return [];
  }
};

export const fetchSearchSuggestions = async (query: string): Promise<string[]> => {
  if (!query || query.length < 2) return [];
  
  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Provide a list of 5-7 current, trending sports search queries or relevant topics based on the partial input: "${query}". Focus on live events, famous players, or active competitions. Return the results as a simple JSON array of strings.`,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      },
    });

    const suggestions = JSON.parse(response.text || "[]");
    return Array.isArray(suggestions) ? suggestions : [];
  } catch (error) {
    console.error("Error fetching suggestions:", error);
    return [];
  }
};

export const fetchTodayHighlights = async (favoriteNames: string[] = []) => {
  let prompt = "List the top 5 most important live or upcoming sports events today globally (Football, Basketball, Tennis, etc.). Include team names and competition name. Seek official highlight or preview video links.";
  if (favoriteNames.length > 0) {
    prompt = `Prioritize and highlight information for the following favorite competitions: ${favoriteNames.join(', ')}. ${prompt} Make sure to clearly mark these preferred results at the top if there is news available for them.`;
  }
  return querySportsInfo(prompt);
};

export const fetchLiveScores = async () => {
  const ai = getAI();
  const prompt = `Find at least 8 currently ongoing (LIVE) major sports match scores globally. 
  For each match provide: 
  - homeTeam name
  - awayTeam name
  - current score
  - match period/minute
  - homeLogo (Direct URL to the home team's official logo image)
  - awayLogo (Direct URL to the away team's official logo image)
  - isSignificant (Boolean for important matches like recent goals or major upsets)

  Use Google Search to find current data and official logo URLs. Return as a JSON array.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              homeTeam: { type: Type.STRING },
              awayTeam: { type: Type.STRING },
              score: { type: Type.STRING },
              period: { type: Type.STRING },
              homeLogo: { type: Type.STRING },
              awayLogo: { type: Type.STRING },
              isSignificant: { type: Type.BOOLEAN }
            },
            required: ["homeTeam", "awayTeam", "score", "isSignificant"]
          }
        }
      },
    });
    
    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("Error fetching live scores:", error);
    return [];
  }
};

export const fetchMatchDetails = async (matchDescription: string) => {
  const ai = getAI();
  const prompt = `Provide comprehensive real-time details for the match: "${matchDescription}". 
  Include: 
  1. A summary of the match context and current feel.
  2. Starting Lineups (as a single string).
  3. Key Events (List of strings describing goals, cards, etc.).
  4. Statistics: Possession %, Shots on Target, Corners, Fouls.
  5. homeLogo and awayLogo (URLs to official logo images).
  
  Format the results as JSON. Use Google Search to find current, accurate live data and logos.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            lineups: { type: Type.STRING },
            events: { type: Type.ARRAY, items: { type: Type.STRING } },
            homeLogo: { type: Type.STRING },
            awayLogo: { type: Type.STRING },
            stats: {
              type: Type.OBJECT,
              properties: {
                possession: { type: Type.STRING },
                shotsOnTarget: { type: Type.STRING },
                corners: { type: Type.STRING },
                fouls: { type: Type.STRING }
              },
              required: ["possession", "shotsOnTarget", "corners", "fouls"]
            }
          },
          required: ["summary", "stats"]
        }
      }
    });

    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources = groundingChunks
      .filter((chunk: any) => chunk.web)
      .map((chunk: any) => ({
        title: chunk.web.title,
        uri: chunk.web.uri,
        isVideo: isVideoLink(chunk.web.title || '', chunk.web.uri || '')
      }));

    const data = JSON.parse(response.text || "{}");
    return { ...data, sources };
  } catch (error) {
    console.error("Error fetching match details:", error);
    throw error;
  }
};

export const fetchCompetitionStandings = async (competitionName: string) => {
  return querySportsInfo(`Get the current full league table standings for ${competitionName}. Include position, team name, points, and games played. Use markdown table format.`);
};

/**
 * Breaks a script into distinct visual scenes for storyboard panels.
 */
export const analyzeScript = async (script: string) => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: `Analyze the following movie or story script and break it down into key visual scenes for a storyboard. For each scene, provide a detailed visual description suitable for image generation. Output JSON.\n\nScript: ${script}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          scenes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                description: { type: Type.STRING, description: "Detailed visual prompt for image generation." },
                sceneTitle: { type: Type.STRING, description: "Short title of the scene." }
              },
              required: ["description", "sceneTitle"]
            }
          }
        },
        required: ["scenes"]
      }
    }
  });

  try {
    return JSON.parse(response.text || '{"scenes": []}');
  } catch (e) {
    console.error("Failed to parse script analysis", e);
    return { scenes: [] };
  }
};

/**
 * Generates an image for a single storyboard panel.
 */
export const generatePanelImage = async (visualPrompt: string, style: string = 'Cinematic') => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        { text: `Artistic style: ${style}. Professional film storyboard art: ${visualPrompt}` }
      ]
    },
    config: {
      imageConfig: {
        aspectRatio: "16:9"
      }
    }
  });

  const part = response.candidates?.[0]?.content?.parts.find(p => p.inlineData);
  if (part?.inlineData) {
    return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
  }
  throw new Error("No image data returned from Gemini");
};

export const generateVeoVideo = async (
  prompt: string, 
  imageBase64: string, 
  aspectRatio: '16:9' | '9:16' | '1:1' | '21:9' = '16:9', 
  onStatusUpdate?: (status: string) => void
) => {
  const ai = getAI();
  
  onStatusUpdate?.("Initializing video engine...");
  
  let operation = await ai.models.generateVideos({
    model: 'veo-3.1-fast-generate-preview',
    prompt: prompt || 'Cinematic slow motion movement',
    image: {
      imageBytes: imageBase64,
      mimeType: 'image/jpeg',
    },
    config: {
      numberOfVideos: 1,
      resolution: '720p',
      aspectRatio: aspectRatio as any // Cast to any because the SDK types might be restricted to 16:9/9:16
    }
  });

  while (!operation.done) {
    onStatusUpdate?.("Rendering video frames (this usually takes 1-2 minutes)...");
    await new Promise(resolve => setTimeout(resolve, 10000));
    operation = await ai.operations.getVideosOperation({ operation: operation });
  }

  const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!downloadLink) throw new Error("Video generation failed - no URI returned");
  
  const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
  if (!response.ok) throw new Error("Failed to fetch generated video bytes");
  
  const blob = await response.blob();
  return URL.createObjectURL(blob);
};
