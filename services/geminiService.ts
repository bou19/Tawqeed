
import { GoogleGenAI } from "@google/genai";
import { ResearchResult, GroundingChunk, Source } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable not set.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

export const fetchScientificResearch = async (query: string): Promise<ResearchResult> => {
  if (!query) {
    throw new Error("Query cannot be empty.");
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Perform a scientific web research on the following topic: "${query}". Provide a concise and informative summary based on credible web sources.`,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const summary = response.text;
    const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    
    const sources: Source[] = (rawChunks as GroundingChunk[] || [])
      .map((chunk) => chunk.web)
      .filter((source, index, self) => 
        source && source.uri && index === self.findIndex((s) => s.uri === source.uri)
      );

    return { summary, sources };
  } catch (error) {
    console.error("Error fetching from Gemini API:", error);
    if (error instanceof Error) {
        return { summary: `An error occurred: ${error.message}. Please check your API key and network connection.`, sources: [] };
    }
    return { summary: "An unknown error occurred.", sources: [] };
  }
};
