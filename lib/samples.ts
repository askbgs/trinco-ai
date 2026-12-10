import type { TripPreferences } from "@/types/itinerary";

/**
 * Curated starting points built from seeded destinations (not AI output).
 * Each one pre-fills the planner so the AI can personalise it.
 */
export const SAMPLE_TRIPS: {
  id: string;
  title: Record<"en" | "ta" | "si", string>;
  blurb: Record<"en" | "ta" | "si", string>;
  stops: string[];
  durationLabel: Record<"en" | "ta" | "si", string>;
  prefs: Partial<TripPreferences>;
}[] = [
  {
    id: "temples-and-fort",
    title: { en: "Temples, Fort & Legends", ta: "ஆலயங்கள், கோட்டை & கதைகள்", si: "කෝවිල්, බලකොටුව සහ ජනප්‍රවාද" },
    blurb: {
      en: "A cultural half day on the Swami Rock headland.",
      ta: "சுவாமி மலைப் பகுதியில் அரை நாள் கலாச்சாரப் பயணம்.",
      si: "ස්වාමි පර්වත අග්‍රය වටා සංස්කෘතික අර්ධ දිනයක්.",
    },
    stops: ["fort-frederick", "gokanna-temple", "koneswaram-temple", "lovers-leap", "pathirakali-amman-temple"],
    durationLabel: { en: "Half day", ta: "அரை நாள்", si: "අර්ධ දිනය" },
    prefs: { destination: "Trincomalee", durationKey: "half", interests: ["temples", "history", "culture"], style: "relaxed", group: "family", transport: "tuktuk" },
  },
  {
    id: "coast-and-coral",
    title: { en: "Coast & Coral", ta: "கடற்கரை & பவளப்பாறை", si: "වෙරළ සහ කොරල්" },
    blurb: {
      en: "Snorkel Pigeon Island, then laze on Nilaveli and Uppuveli.",
      ta: "புறா தீவில் ஸ்நோர்கலிங், பின்னர் நிலாவெளி, உப்புவெளி கடற்கரைகள்.",
      si: "පරෙවි දූපතේ ස්නෝකලිං, පසුව නිලාවේලි සහ උප්පුවේලි වෙරළ.",
    },
    stops: ["nilaveli-beach", "pigeon-island-national-park", "uppuveli-beach", "trincomalee-war-cemetery"],
    durationLabel: { en: "1 day", ta: "1 நாள்", si: "දින 1" },
    prefs: { destination: "Nilaveli", durationKey: "1", interests: ["beaches", "wildlife", "relaxation"], style: "balanced", group: "couple", transport: "tuktuk" },
  },
  {
    id: "trinco-in-two",
    title: { en: "Trincomalee in 2 Days", ta: "2 நாட்களில் திருகோணமலை", si: "දින 2කින් ත්‍රිකුණාමලය" },
    blurb: {
      en: "The highlights for families: beaches, temples, hot springs and history.",
      ta: "குடும்பங்களுக்கான சிறப்பம்சங்கள்: கடற்கரை, ஆலயம், வெந்நீரூற்று, வரலாறு.",
      si: "පවුල් සඳහා විශේෂාංග: වෙරළ, කෝවිල්, උණු දිය ළිං සහ ඉතිහාසය.",
    },
    stops: ["koneswaram-temple", "fort-frederick", "kanniya-hot-springs", "nilaveli-beach", "pigeon-island-national-park", "marble-beach"],
    durationLabel: { en: "2 days", ta: "2 நாட்கள்", si: "දින 2" },
    prefs: { destination: "Trincomalee", durationKey: "2", interests: ["beaches", "temples", "family", "history"], style: "balanced", group: "family", transport: "car" },
  },
];
