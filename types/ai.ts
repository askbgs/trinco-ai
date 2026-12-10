export type ChatMessage = { role: "user" | "assistant"; content: string };

export type Recommendation = {
  name: string;
  destinationSlug: string | null;
  reason: string;
  kind: "attraction" | "experience" | "hidden_gem" | "alternative";
  external: boolean;
  mapsUrl: string | null;
};

export type RecommendationResult = {
  summary: string;
  suggestedRoute: string[];
  recommendations: Recommendation[];
};
