
import { GoogleGenAI, Type } from "@google/genai";
import { VisitedPlace } from "../types";

// Strictly use the environment variable as per system instructions
const apiKey = process.env.API_KEY as string;
const ai = new GoogleGenAI({ apiKey });

// Search for a specific place and get coordinates
export const searchPlace = async (query: string): Promise<{ name: string, country: string, lat: number, lng: number, summary: string } | null> => {
    if (!apiKey) {
        console.error("API Key is missing from process.env");
        return null;
    }

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `Identify the geographic location of: "${query}". 
            Return a JSON object with:
            1. 'name': The most famous, specific landmark name associated with this search.
            2. 'country': The country name.
            3. 'lat': Latitude. 
            4. 'lng': Longitude.
            5. 'summary': A very short 1-sentence cool summary.
            
            CRITICAL INSTRUCTION FOR COORDINATES:
            Do NOT return the geometric center of the building/park if it is not on a road.
            Return the coordinates of the MAIN ENTRANCE, a PUBLIC SQUARE, or a STREET-LEVEL VIEWING SPOT associated with the location.
            This is to ensure Google Street View works.
            `,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        name: { type: Type.STRING },
                        country: { type: Type.STRING },
                        lat: { type: Type.NUMBER },
                        lng: { type: Type.NUMBER },
                        summary: { type: Type.STRING }
                    },
                    required: ["name", "country", "lat", "lng", "summary"]
                }
            }
        });

        const text = response.text;
        if (!text) return null;
        return JSON.parse(text);
    } catch (error) {
        console.error("Gemini Search Error:", error);
        return null;
    }
};

// Helper to generate a cool "Achievement Badge" description for a newly added country
export const generateCountryBadge = async (placeName: string): Promise<string> => {
  if (!apiKey) return "Explorer of " + placeName;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Generate a very short, cool, gamified achievement title (max 5 words) for visiting ${placeName}. 
      Examples: "Master of the Swiss Alps", "Guardian of the Sahara", "Tokyo Drifter", "Street Walker of NYC". 
      Output ONLY the title text.`,
    });
    return response.text.trim();
  } catch (error) {
    console.error("Gemini API Error:", error);
    return `Traveler of ${placeName}`;
  }
};

// Generate travel advice/insight based on visited places
export const generateTravelInsights = async (visited: VisitedPlace[]): Promise<string> => {
  if (!apiKey) return "Configure your API Key to receive personalized travel insights powered by Gemini AI.";

  const visitedNames = visited.map(v => v.name).join(", ");
  
  if (visited.length === 0) {
    return "Your map is a blank canvas! Start by marking your home country or your first adventure. The world is waiting.";
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `I have visited these places: ${visitedNames}.
      Based on this list, suggest 1 specific next specific landmark or city (not just country) to visit that complements my travel history.
      Give a 2-sentence reason why it fits my "vibe".
      Keep the tone inspiring, adventurous, and slightly futuristic.`,
    });
    return response.text.trim();
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Unable to generate insights at the moment.";
  }
};

// Chat with the Travel AI
export const chatWithTravelAI = async (
  history: { role: 'user' | 'model'; content: string }[],
  currentMessage: string,
  visited: VisitedPlace[]
): Promise<string> => {
    if (!apiKey) return "API Key missing.";

    const visitedContext = visited.map(v => v.name).join(", ");
    
    try {
        const chat = ai.chats.create({
            model: 'gemini-2.5-flash',
            config: {
                systemInstruction: `You are TerraGuide, an AI travel companion embedded in a futuristic map app. 
                The user has visited: [${visitedContext}].
                Your style is concise, witty, and encouraging. 
                Keep responses under 100 words.
                Focus on hidden gems, specific streets, cultural insights, or adventure tips.`
            }
        });
        
        const response = await chat.sendMessage({
            message: currentMessage
        });

        return response.text;
    } catch (error) {
        console.error("Gemini Chat Error", error);
        return "Communication systems offline. Try again later.";
    }
}
