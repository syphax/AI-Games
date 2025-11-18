import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getMissionBriefing = async (wave: number, citiesLeft: number): Promise<string> => {
  try {
    const prompt = `
      You are a gritty sci-fi orbital defense commander briefing a tactical officer (the player).
      Current Status:
      - Incoming Wave: ${wave}
      - Operational Cities Remaining: ${citiesLeft}
      
      Generate a very short (maximum 2 sentences), urgent, and atmospheric mission briefing. 
      Warn about increasing speed or density of enemy warheads. 
      Do not mention specific game mechanics like "click to shoot", keep it in-universe.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        maxOutputTokens: 60,
        temperature: 0.8,
      }
    });

    return response.text || `Wave ${wave} incoming. Hostiles detected. Defend the remaining cities at all costs.`;
  } catch (error) {
    console.error("Failed to fetch briefing", error);
    return `Wave ${wave} incoming. Radar tracking multiple inbound warheads. Prepare for engagement.`;
  }
};
