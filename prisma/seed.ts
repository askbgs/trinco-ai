/**
 * Seed script — idempotent (safe to run on every deploy).
 *
 * All seeded destination content is marked PENDING_VERIFICATION: it was compiled as demo
 * content and must be reviewed by a local admin before being marked VERIFIED.
 * No ticket prices, exact opening hours or seasonal availability are stated.
 * Tamil and Sinhala text is marked reviewed=false until checked by a native speaker.
 */
import "dotenv/config";
import { PrismaClient } from "../lib/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

const categories = [
  { slug: "beaches", name: "Beaches", nameTa: "கடற்கரைகள்", nameSi: "වෙරළ", icon: "Umbrella", description: "Golden sand and calm bays on the east coast." },
  { slug: "historical-sites", name: "Historical Sites", nameTa: "வரலாற்று இடங்கள்", nameSi: "ඓතිහාසික ස්ථාන", icon: "Landmark", description: "Forts, ruins and colonial heritage." },
  { slug: "religious-places", name: "Religious Places", nameTa: "வழிபாட்டுத் தலங்கள்", nameSi: "ආගමික ස්ථාන", icon: "Church", description: "Kovils, viharas and sacred sites." },
  { slug: "nature", name: "Nature", nameTa: "இயற்கை", nameSi: "සොබාදහම", icon: "Trees", description: "Springs, cliffs, lagoons and viewpoints." },
  { slug: "wildlife", name: "Wildlife", nameTa: "வனவிலங்குகள்", nameSi: "වනජීවී", icon: "PawPrint", description: "National parks and marine life." },
  { slug: "adventure", name: "Adventure", nameTa: "சாகசம்", nameSi: "වික්‍රමාන්විත", icon: "Mountain", description: "Hikes, dives and active days out." },
  { slug: "cultural-experiences", name: "Cultural Experiences", nameTa: "கலாச்சார அனுபவங்கள்", nameSi: "සංස්කෘතික අත්දැකීම්", icon: "Drama", description: "Museums, traditions and local life." },
  { slug: "water-activities", name: "Water Activities", nameTa: "நீர் விளையாட்டுகள்", nameSi: "ජල ක්‍රීඩා", icon: "Waves", description: "Snorkelling, diving and boat trips." },
  { slug: "family-attractions", name: "Family Attractions", nameTa: "குடும்ப இடங்கள்", nameSi: "පවුලේ ආකර්ෂණ", icon: "Users", description: "Easy, safe outings for all ages." },
  { slug: "photography-spots", name: "Photography Spots", nameTa: "புகைப்பட இடங்கள்", nameSi: "ඡායාරූප ස්ථාන", icon: "Camera", description: "Viewpoints and golden-hour scenes." },
];

type Seed = {
  slug: string;
  name: string;
  category: string;
  region?: string;
  address: string;
  latitude: number;
  longitude: number;
  description: string;
  fullDescription: string;
  tags: string[];
  thingsToDo: string[];
  estimatedVisitDuration: string;
  visitMinutes: number;
  bestSeason: string;
  accessibilityInfo: string;
  familyFriendly: boolean;
  culturalInformation?: string;
  travelTips: string;
  howToGetThere: string;
  featured?: boolean;
  popularity: number;
  status?: "PENDING_VERIFICATION" | "DRAFT";
  ta: { name: string; description: string };
  si: { name: string; description: string };
};

const EAST_COAST_SEASON =
  "The east coast is generally drier with calmer seas from about April to September/October. The north-east monsoon (roughly November to February) can bring heavy rain and rough seas — check local conditions.";

const destinations: Seed[] = [
  {
    slug: "koneswaram-temple",
    name: "Koneswaram Temple",
    category: "religious-places",
    address: "Swami Rock, Fort Frederick, Trincomalee",
    latitude: 8.5826,
    longitude: 81.2452,
    description: "Revered clifftop Hindu temple dedicated to Lord Shiva, perched on Swami Rock above the Indian Ocean.",
    fullDescription:
      "Thirukoneswaram (Koneswaram) is one of the most important Hindu temples in Sri Lanka and is counted among the Pancha Ishwarams, the five ancient abodes of Lord Shiva on the island. The original temple complex was destroyed by the Portuguese in the 17th century; the present temple was rebuilt in the 20th century on Swami Rock (Konamalai). The approach passes through Fort Frederick, and the temple terrace offers sweeping views of the ocean and the harbour. A large statue of Lord Shiva stands near the entrance.",
    tags: ["temples", "culture", "history", "photography"],
    thingsToDo: ["Attend a pooja respectfully", "Take in the clifftop ocean views", "Visit the Shiva statue", "Combine with Fort Frederick and Lovers' Leap"],
    estimatedVisitDuration: "1–1.5 hours",
    visitMinutes: 75,
    bestSeason: "Year-round. Mornings and late afternoons are cooler. " + EAST_COAST_SEASON,
    accessibilityInfo: "The road reaches close to the temple, but there are slopes and steps near the shrine. Surfaces can be hot when barefoot.",
    familyFriendly: true,
    culturalInformation:
      "An active place of worship. Dress modestly (shoulders and knees covered); remove footwear before entering the temple area. Men may be asked to remove shirts in inner areas, following custom. Ask before photographing worshippers or rituals. Puja times and festival days vary — please verify locally.",
    travelTips: "Go early morning to avoid the midday heat. Carry water and a cloth to cover shoulders. Footwear can be left at the designated area. Monkeys are common — keep food out of sight.",
    howToGetThere: "Drive or take a tuk-tuk through the Fort Frederick gate to the end of the road below Swami Rock (about 2–3 km from Trincomalee town centre).",
    featured: true,
    popularity: 98,
    ta: { name: "திருக்கோணேஸ்வரம் ஆலயம்", description: "இந்து சமுத்திரத்தை நோக்கிய சுவாமி மலையில் அமைந்துள்ள, சிவபெருமானுக்கான புகழ்பெற்ற பழமையான ஆலயம்." },
    si: { name: "කෝනේශ්වරම් කෝවිල", description: "ඉන්දියන් සාගරයට ඉහළින් ස්වාමි පර්වතය මත පිහිටි, ශිව දෙවියන්ට කැප වූ සුප්‍රසිද්ධ හින්දු කෝවිල." },
  },
  {
    slug: "fort-frederick",
    name: "Fort Frederick",
    category: "historical-sites",
    address: "Fort Frederick, Trincomalee",
    latitude: 8.5745,
    longitude: 81.2405,
    description: "Colonial-era fort first built by the Portuguese, later held by the Dutch and British, guarding the headland to Swami Rock.",
    fullDescription:
      "Fort Frederick occupies the rocky headland between Back Bay and Dutch Bay. The Portuguese first fortified the site in the early 17th century, using stone from the destroyed Koneswaram temple. It was later taken and rebuilt by the Dutch and then held by the British, who named it after Prince Frederick, Duke of York. Much of the fort is still an active military area, but visitors pass through the old gateway on the way to Koneswaram and can see colonial walls, old buildings and the spotted deer that graze inside.",
    tags: ["history", "photography", "culture", "family"],
    thingsToDo: ["Photograph the historic gateway", "Spot the free-roaming deer", "Walk or drive up to Swami Rock"],
    estimatedVisitDuration: "30–60 minutes",
    visitMinutes: 45,
    bestSeason: "Year-round; early morning or late afternoon for softer light and cooler temperatures.",
    accessibilityInfo: "Paved road through the fort; some areas are restricted military zones. Uneven ground around old walls.",
    familyFriendly: true,
    culturalInformation: "Part of the fort is used by the Sri Lanka Army. Follow signage and do not photograph military installations or personnel.",
    travelTips: "Do not feed the deer. Respect restricted-area signs. Combine with Koneswaram Temple and Lovers' Leap as one outing.",
    howToGetThere: "At the northern end of Trincomalee town, about 1–2 km from the bus stand; easily reached by tuk-tuk or on foot.",
    featured: true,
    popularity: 90,
    ta: { name: "பிரெட்ரிக் கோட்டை", description: "போர்த்துக்கேயரால் கட்டப்பட்டு, பின்னர் ஒல்லாந்தர் மற்றும் பிரித்தானியரால் ஆளப்பட்ட காலனித்துவ காலக் கோட்டை." },
    si: { name: "ෆෙඩ්රික් බලකොටුව", description: "පෘතුගීසීන් ඉදිකළ, පසුව ලන්දේසි හා බ්‍රිතාන්‍යයන් පාලනය කළ යටත්විජිත යුගයේ බලකොටුව." },
  },
  {
    slug: "trincomalee-harbour",
    name: "Trincomalee Harbour",
    category: "photography-spots",
    address: "Inner Harbour, Trincomalee",
    latitude: 8.55,
    longitude: 81.2167,
    description: "One of the largest natural deep-water harbours in the world, with centuries of maritime history.",
    fullDescription:
      "Trincomalee's natural harbour has drawn traders, navies and colonial powers for centuries thanks to its deep, sheltered waters. It played a strategic role during the Second World War and remains an important naval and commercial port. Visitors usually enjoy it from viewpoints such as Swami Rock, Fort Frederick and Hood's Tower, or from licensed harbour boat trips when available.",
    tags: ["history", "photography", "nature"],
    thingsToDo: ["Watch sunset over the bay", "Take a licensed harbour boat trip (verify availability)", "Combine with Hood's Tower Museum"],
    estimatedVisitDuration: "1–2 hours",
    visitMinutes: 90,
    bestSeason: EAST_COAST_SEASON,
    accessibilityInfo: "Viewpoints vary; town-side promenades are flat, hilltop viewpoints involve slopes.",
    familyFriendly: true,
    culturalInformation: "Large parts of the harbour shoreline are naval or port areas. Do not photograph naval vessels or installations where signs prohibit it.",
    travelTips: "Late afternoon light is best for photography. Only use licensed operators for boat trips and wear life jackets.",
    howToGetThere: "The harbour wraps around the western and southern side of Trincomalee town; viewpoints are within 5 km of the centre.",
    popularity: 70,
    ta: { name: "திருகோணமலை துறைமுகம்", description: "உலகின் மிகப்பெரிய இயற்கை ஆழ்கடல் துறைமுகங்களில் ஒன்று; நூற்றாண்டுகால கடல்சார் வரலாறு கொண்டது." },
    si: { name: "ත්‍රිකුණාමලය වරාය", description: "ලොව විශාලතම ස්වභාවික ගැඹුරු මුහුදු වරායන්ගෙන් එකක්; සියවස් ගණනක සමුද්‍රීය ඉතිහාසයක් සහිතයි." },
  },
  {
    slug: "nilaveli-beach",
    name: "Nilaveli Beach",
    category: "beaches",
    address: "Nilaveli, about 15 km north of Trincomalee",
    latitude: 8.695,
    longitude: 81.195,
    description: "A long, quiet stretch of soft sand and turquoise water — and the departure point for Pigeon Island.",
    fullDescription:
      "Nilaveli is one of the best-known beaches on Sri Lanka's east coast: a wide, gently curving beach with shallow water in the calm season. It is quieter than many west- and south-coast beaches and is lined with hotels and guesthouses. Boats to Pigeon Island National Park leave from here.",
    tags: ["beaches", "relaxation", "family", "photography", "nature"],
    thingsToDo: ["Swim in the calm season", "Sunrise beach walk", "Boat trip to Pigeon Island", "Fresh seafood lunch"],
    estimatedVisitDuration: "Half day",
    visitMinutes: 180,
    bestSeason: EAST_COAST_SEASON,
    accessibilityInfo: "Soft sand; limited wheelchair access except via some hotels. Shade is limited around midday.",
    familyFriendly: true,
    culturalInformation: "Swimwear is fine on the beach but cover up when walking into villages or shops. Topless sunbathing is not permitted in Sri Lanka.",
    travelTips: "Swim only in calm conditions and avoid swimming alone; there are generally no lifeguards. Use reef-safe sunscreen and drink plenty of water.",
    howToGetThere: "About 15 km north of Trincomalee on the coastal road (B424/Nilaveli road) — around 25–35 minutes by tuk-tuk or car.",
    featured: true,
    popularity: 95,
    ta: { name: "நிலாவெளி கடற்கரை", description: "மென்மையான மணலும் நீலப்பச்சை நீரும் கொண்ட அமைதியான நீண்ட கடற்கரை; புறா தீவுக்கான படகுகள் இங்கிருந்து புறப்படுகின்றன." },
    si: { name: "නිලාවේලි වෙරළ", description: "සිනිඳු වැලි සහ නිල්-කොළ පැහැ ජලය සහිත නිස්කලංක දිගු වෙරළ තීරයක්; පරෙවි දූපතට බෝට්ටු පිටත් වන ස්ථානයයි." },
  },
  {
    slug: "pigeon-island-national-park",
    name: "Pigeon Island National Park",
    category: "water-activities",
    address: "Off Nilaveli Beach, Trincomalee District",
    latitude: 8.7215,
    longitude: 81.2056,
    description: "A marine national park with shallow coral reefs, reef fish, turtles and blacktip reef sharks — superb for snorkelling.",
    fullDescription:
      "Pigeon Island National Park lies a short boat ride off Nilaveli. It protects one of the best remaining coral reefs in Sri Lanka and is named after the rock pigeons that nest on the island. Snorkellers commonly see colourful reef fish, sea turtles and harmless blacktip reef sharks. The park is managed by the Department of Wildlife Conservation; visitor numbers and rules may change to protect the reef.",
    tags: ["wildlife", "adventure", "nature", "beaches", "photography"],
    thingsToDo: ["Snorkel the coral reef", "Spot blacktip reef sharks and turtles", "Short walk to the island viewpoint"],
    estimatedVisitDuration: "2.5–4 hours including boat",
    visitMinutes: 210,
    bestSeason: "Usually best when the sea is calm, roughly April–October. Trips may be suspended in rough weather. " + EAST_COAST_SEASON,
    accessibilityInfo: "Requires boarding a small boat from the beach and walking on rocky, uneven shore. Not suitable for wheelchairs.",
    familyFriendly: true,
    culturalInformation: "A protected area: do not touch, stand on or collect coral, shells or marine life. Plastic and food restrictions may apply.",
    travelTips: "Go early in the morning before crowds and wind. Entry tickets and boat arrangements are made at Nilaveli — confirm current fees and rules locally. Wear a life jacket if you are not a confident swimmer.",
    howToGetThere: "Boats leave from Nilaveli Beach; the crossing usually takes around 10–15 minutes.",
    featured: true,
    popularity: 96,
    ta: { name: "புறா தீவு தேசிய பூங்கா", description: "பவளப்பாறைகள், வண்ண மீன்கள், கடலாமைகள் கொண்ட கடல் தேசிய பூங்கா — ஸ்நோர்கலிங்குக்குச் சிறந்தது." },
    si: { name: "පරෙවි දූපත් ජාතික වනෝද්‍යානය", description: "කොරල් පර, වර්ණවත් මසුන් සහ කැස්බෑවුන් සහිත සමුද්‍ර ජාතික වනෝද්‍යානය — ස්නෝකලිං සඳහා විශිෂ්ටයි." },
  },
  {
    slug: "uppuveli-beach",
    name: "Uppuveli Beach",
    category: "beaches",
    address: "Uppuveli, about 5 km north of Trincomalee town",
    latitude: 8.61,
    longitude: 81.214,
    description: "A relaxed beach close to town with guesthouses, beach cafés and easy sunrise swims.",
    fullDescription:
      "Uppuveli is the closest popular beach to Trincomalee town, making it a convenient base. The beach has a laid-back atmosphere with small hotels, dive shops and restaurants along the sand. It is also close to the Trincomalee War Cemetery.",
    tags: ["beaches", "relaxation", "food", "family"],
    thingsToDo: ["Morning swim in calm season", "Beachfront dinner", "Dive or snorkel trips with licensed operators"],
    estimatedVisitDuration: "2–4 hours",
    visitMinutes: 150,
    bestSeason: EAST_COAST_SEASON,
    accessibilityInfo: "Sandy beach; some beachfront restaurants have step-free access from the road.",
    familyFriendly: true,
    culturalInformation: "Dress modestly away from the beach. Respect fishermen's boats and nets on the sand.",
    travelTips: "Sea conditions change quickly in the monsoon — check before swimming. Great base if you don't want to travel far each day.",
    howToGetThere: "About 5 km north of the town centre on the Nilaveli road — roughly 10–15 minutes by tuk-tuk.",
    featured: true,
    popularity: 85,
    ta: { name: "உப்புவெளி கடற்கரை", description: "நகருக்கு அருகில் உள்ள, விருந்தினர் இல்லங்களும் கடற்கரை உணவகங்களும் கொண்ட அமைதியான கடற்கரை." },
    si: { name: "උප්පුවේලි වෙරළ", description: "නගරයට ආසන්න, ආගන්තුක නිවාස සහ වෙරළ අවන්හල් සහිත සන්සුන් වෙරළක්." },
  },
  {
    slug: "marble-beach",
    name: "Marble Beach",
    category: "beaches",
    address: "China Bay area, south of Trincomalee (Sri Lanka Air Force managed)",
    latitude: 8.51,
    longitude: 81.265,
    description: "A sheltered bay with exceptionally clear, calm water, managed by the Sri Lanka Air Force.",
    fullDescription:
      "Marble Beach is a small, sheltered bay known for very clear water that gives the beach its name. It is located within an area managed by the Sri Lanka Air Force, which operates facilities for visitors. Access arrangements and any entrance charges are set by the management and can change.",
    tags: ["beaches", "relaxation", "family", "photography"],
    thingsToDo: ["Swim in clear calm water", "Picnic in the shade", "Photography of the bay"],
    estimatedVisitDuration: "2–3 hours",
    visitMinutes: 150,
    bestSeason: EAST_COAST_SEASON,
    accessibilityInfo: "Vehicle access to the car park; sandy paths to the water.",
    familyFriendly: true,
    culturalInformation: "Located in a military-managed area — follow staff instructions and photography rules.",
    travelTips: "Confirm access rules and opening arrangements before you go. Bring water and snacks if facilities are limited.",
    howToGetThere: "South of Trincomalee town via the China Bay area — roughly 30–40 minutes by car or tuk-tuk depending on route.",
    featured: true,
    popularity: 80,
    ta: { name: "மார்பிள் கடற்கரை", description: "இலங்கை விமானப்படையால் நிர்வகிக்கப்படும், மிகத் தெளிவான அமைதியான நீர் கொண்ட வளைகுடா." },
    si: { name: "මාබල් වෙරළ", description: "ශ්‍රී ලංකා ගුවන් හමුදාව විසින් කළමනාකරණය කරන, ඉතා පැහැදිලි සන්සුන් ජලය සහිත බොක්කක්." },
  },
  {
    slug: "kanniya-hot-springs",
    name: "Kanniya Hot Springs",
    category: "nature",
    address: "Kanniya, about 8 km west of Trincomalee",
    latitude: 8.5965,
    longitude: 81.172,
    description: "Seven shallow wells of naturally warm water, each said to be a slightly different temperature, steeped in legend.",
    fullDescription:
      "The Kanniya hot springs are seven square wells fed by warm natural springs. Visitors traditionally draw water with a bucket and pour it over themselves rather than bathing in the wells. The site is linked in local tradition to the Ramayana and King Ravana, and there are archaeological remains of an old Buddhist monastery nearby. The site is managed by the authorities, and facilities and charges may change.",
    tags: ["nature", "culture", "history", "family", "relaxation"],
    thingsToDo: ["Feel the different temperatures of the seven wells", "Pour warm water over your feet or head", "See the nearby archaeological ruins"],
    estimatedVisitDuration: "45–60 minutes",
    visitMinutes: 50,
    bestSeason: "Year-round. Early morning or late afternoon is more comfortable.",
    accessibilityInfo: "Mostly flat but surfaces around the wells are wet and can be slippery.",
    familyFriendly: true,
    culturalInformation: "Considered a sacred site by many visitors. Dress modestly and follow posted rules about bathing.",
    travelTips: "Bring a small towel. Expect crowds on weekends and holidays. Keep children close on wet stones.",
    howToGetThere: "About 8 km from Trincomalee town along the Trincomalee–Anuradhapura road (A12), then a short side road — around 15–20 minutes by tuk-tuk.",
    popularity: 75,
    ta: { name: "கன்னியா வெந்நீரூற்று", description: "சற்று வேறுபட்ட வெப்பநிலைகளைக் கொண்டதாகக் கூறப்படும் ஏழு வெந்நீர்க் கிணறுகள்; புராணக் கதைகளுடன் தொடர்புடையது." },
    si: { name: "කන්නියා උණු දිය ළිං", description: "එකිනෙකට තරමක් වෙනස් උෂ්ණත්ව ඇතැයි කියන උණු දිය ළිං හතක්; ජනප්‍රවාද සමඟ බැඳී ඇත." },
  },
  {
    slug: "lovers-leap",
    name: "Lovers' Leap",
    category: "photography-spots",
    address: "Swami Rock, Fort Frederick, Trincomalee",
    latitude: 8.5834,
    longitude: 81.2462,
    description: "A dramatic cliff edge on Swami Rock with sweeping sea views and a famous colonial-era legend.",
    fullDescription:
      "Lovers' Leap is the sheer seaward cliff of Swami Rock beside Koneswaram Temple. According to a popular local legend, a young Dutch woman, Francina van Reede, leapt from here in the late 17th century after her lover sailed away; a memorial pillar recalls the story. Versions of the legend differ. Today it is one of the best viewpoints in Trincomalee.",
    tags: ["photography", "history", "nature"],
    thingsToDo: ["Take in the panoramic sea view", "Read the memorial inscription", "Watch for dolphins or whales from the cliff in season (not guaranteed)"],
    estimatedVisitDuration: "20–30 minutes",
    visitMinutes: 25,
    bestSeason: "Year-round; best light early morning and late afternoon.",
    accessibilityInfo: "Close to the temple road, but the cliff edge has limited railings in places — supervise children closely.",
    familyFriendly: true,
    culturalInformation: "Part of a sacred area around Koneswaram — dress respectfully.",
    travelTips: "Stay well back from the cliff edge and never climb over barriers. Combine with Koneswaram Temple.",
    howToGetThere: "Next to Koneswaram Temple at the end of the road through Fort Frederick.",
    popularity: 72,
    ta: { name: "காதலர் பாய்ச்சல் (சுவாமி மலை)", description: "பரந்த கடல் காட்சியும் புகழ்பெற்ற காலனித்துவ காலக் கதையும் கொண்ட சுவாமி மலைக் குன்றின் விளிம்பு." },
    si: { name: "ලවර්ස් ලීප් (ස්වාමි පර්වතය)", description: "පුළුල් මුහුදු දසුනක් සහ ප්‍රසිද්ධ යටත්විජිත යුගයේ ජනප්‍රවාදයක් සහිත ස්වාමි පර්වතයේ ප්‍රපාත මුදුන." },
  },
  {
    slug: "pathirakali-amman-temple",
    name: "Pathirakali Amman Temple",
    category: "religious-places",
    address: "Trincomalee town, near the approach to Fort Frederick",
    latitude: 8.5713,
    longitude: 81.2331,
    description: "A vibrant Hindu kovil dedicated to the goddess Bhadrakali, known for its colourful gopuram and painted ceilings.",
    fullDescription:
      "Sri Pathirakali Amman Kovil is a much-loved Hindu temple in Trincomalee town dedicated to the goddess Bhadrakali, a fierce form of the Divine Mother. It is known for its brightly coloured gopuram (tower) and richly painted interiors. It is an active place of worship, busiest during pujas and festivals.",
    tags: ["temples", "culture", "photography"],
    thingsToDo: ["Admire the colourful gopuram", "Observe a puja respectfully", "Combine with Koneswaram and the town walk"],
    estimatedVisitDuration: "30–45 minutes",
    visitMinutes: 35,
    bestSeason: "Year-round. Festival periods are colourful but crowded — verify dates locally.",
    accessibilityInfo: "Town-centre location with level access to the outer area; footwear must be removed.",
    familyFriendly: true,
    culturalInformation: "Remove footwear, dress modestly and ask before photographing inside or during rituals.",
    travelTips: "Visit in the cooler morning or around evening puja times (verify locally). Keep small change for offerings if you wish.",
    howToGetThere: "In Trincomalee town, a short walk or tuk-tuk ride from the bus stand on the way to Fort Frederick.",
    popularity: 65,
    ta: { name: "பத்திரகாளி அம்மன் கோவில்", description: "வண்ணமயமான கோபுரம் மற்றும் ஓவியக் கூரைகளுக்குப் பெயர் பெற்ற, பத்திரகாளி அம்மனுக்கான ஆலயம்." },
    si: { name: "පත්තිරකාලි අම්මන් කෝවිල", description: "වර්ණවත් ගෝපුරය සහ සිතුවම් සහිත සිවිලිම් සඳහා ප්‍රසිද්ධ, භද්‍රකාලි දේවියට කැප වූ කෝවිලකි." },
  },
  {
    slug: "hoods-tower-museum",
    name: "Hood's Tower Museum",
    category: "historical-sites",
    address: "Ostenburg, Sri Lanka Navy Dockyard, Trincomalee",
    latitude: 8.5435,
    longitude: 81.2195,
    description: "Open-air naval heritage museum on a hilltop inside the Navy Dockyard, with coastal guns and harbour panoramas.",
    fullDescription:
      "Hood's Tower is a historic lookout on Ostenburg hill within the Sri Lanka Navy Dockyard. The surrounding grounds have been developed into an open-air museum displaying coastal artillery and naval heritage from the colonial and Second World War periods, with wide views over Trincomalee harbour. Because it lies within a naval area, access is controlled by the Sri Lanka Navy.",
    tags: ["history", "photography", "family"],
    thingsToDo: ["See historic coastal guns", "Climb to the harbour viewpoint", "Learn about WWII-era Trincomalee"],
    estimatedVisitDuration: "1–1.5 hours",
    visitMinutes: 75,
    bestSeason: "Year-round; mornings are cooler on the exposed hilltop.",
    accessibilityInfo: "Hilltop site with slopes and steps; vehicle access depends on Navy arrangements.",
    familyFriendly: true,
    culturalInformation: "Inside an active naval base — carry ID and follow all security instructions and photography rules.",
    travelTips: "Confirm current visiting arrangements and opening times with the Navy or a local guide before going.",
    howToGetThere: "Via the Sri Lanka Navy Dockyard entrance south-west of Trincomalee town; access is arranged at the dockyard.",
    popularity: 55,
    ta: { name: "ஹூட்ஸ் கோபுர அருங்காட்சியகம்", description: "கடற்படை தளத்திலுள்ள மலை உச்சியில் கடலோரப் பீரங்கிகளும் துறைமுகக் காட்சிகளும் கொண்ட திறந்தவெளி அருங்காட்சியகம்." },
    si: { name: "හූඩ්ස් කුළුණ කෞතුකාගාරය", description: "නාවික තටාකාංගණය තුළ කඳු මුදුනක, වෙරළ ආරක්ෂක කාලතුවක්කු සහ වරාය දසුන් සහිත එළිමහන් කෞතුකාගාරය." },
  },
  {
    slug: "gokanna-temple",
    name: "Gokanna Temple",
    category: "religious-places",
    address: "Fort Frederick area, Trincomalee",
    latitude: 8.58,
    longitude: 81.2435,
    description: "A Buddhist temple in the Fort Frederick area; Gokanna is a historic name associated with Trincomalee in ancient chronicles.",
    fullDescription:
      "Gokanna Raja Maha Viharaya is a Buddhist temple located on the Fort Frederick headland, near the route to Swami Rock. Gokanna is a historical name linked with Trincomalee in ancient Sri Lankan chronicles. The temple offers a peaceful stop and views over the bay.",
    tags: ["temples", "culture", "history"],
    thingsToDo: ["Pay respects at the stupa and shrine", "Enjoy the bay views", "Combine with Fort Frederick and Koneswaram"],
    estimatedVisitDuration: "20–40 minutes",
    visitMinutes: 30,
    bestSeason: "Year-round; Poya (full moon) days are busier.",
    accessibilityInfo: "Some steps and slopes; footwear and hats removed in sacred areas.",
    familyFriendly: true,
    culturalInformation: "Wear white or modest clothing covering shoulders and knees; remove shoes and hats; never pose with your back to a Buddha statue.",
    travelTips: "A quiet place for reflection — keep voices low.",
    howToGetThere: "Inside the Fort Frederick area on the way to Koneswaram Temple.",
    popularity: 50,
    ta: { name: "கோகண்ண விகாரை", description: "பிரெட்ரிக் கோட்டைப் பகுதியிலுள்ள பௌத்த விகாரை; கோகண்ண என்பது பண்டைய நூல்களில் திருகோணமலையுடன் தொடர்புடைய பெயர்." },
    si: { name: "ගෝකණ්ණ විහාරය", description: "ෆෙඩ්රික් බලකොටු ප්‍රදේශයේ පිහිටි බෞද්ධ විහාරයකි; ගෝකණ්ණ යනු පුරාණ වංශකතාවල ත්‍රිකුණාමලය හා බැඳි නාමයකි." },
  },
  {
    slug: "trincomalee-war-cemetery",
    name: "Trincomalee War Cemetery",
    category: "historical-sites",
    address: "Nilaveli Road, near Uppuveli, Trincomalee",
    latitude: 8.6105,
    longitude: 81.2085,
    description: "A peaceful, carefully kept Commonwealth war cemetery for service personnel who died in the region, mostly during WWII.",
    fullDescription:
      "Trincomalee War Cemetery is maintained by the Commonwealth War Graves Commission. Most of those buried here served during the Second World War, including casualties of the Japanese air raids on Trincomalee in April 1942. The neatly kept gardens and headstones make it a quiet, moving place to reflect on the town's wartime history.",
    tags: ["history", "culture"],
    thingsToDo: ["Read the headstones and memorial register", "Learn about the 1942 air raids", "Quiet reflection"],
    estimatedVisitDuration: "30–45 minutes",
    visitMinutes: 35,
    bestSeason: "Year-round; mornings are cooler.",
    accessibilityInfo: "Mostly flat grass paths.",
    familyFriendly: true,
    culturalInformation: "A place of remembrance — dress respectfully and keep noise low.",
    travelTips: "Pairs well with a morning at Uppuveli Beach, which is close by.",
    howToGetThere: "On the Nilaveli road about 5–6 km north of Trincomalee town, near Uppuveli.",
    popularity: 45,
    ta: { name: "திருகோணமலை போர்க் கல்லறை", description: "இரண்டாம் உலகப் போரில் உயிரிழந்தவர்கள் பெரும்பாலானோர் அடக்கம் செய்யப்பட்ட, நன்கு பராமரிக்கப்படும் பொதுநலவாயப் போர்க் கல்லறை." },
    si: { name: "ත්‍රිකුණාමලය යුද සුසාන භූමිය", description: "බොහෝ දෙනා දෙවන ලෝක යුද්ධ සමයේ මියගිය අය වන, මනාව නඩත්තු කරන පොදුරාජ්‍ය මණ්ඩලීය යුද සුසාන භූමිය." },
  },
  {
    slug: "naval-and-maritime-museum",
    name: "Naval and Maritime Museum",
    category: "cultural-experiences",
    address: "Trincomalee town (Sri Lanka Navy)",
    latitude: 8.569,
    longitude: 81.2338,
    description: "A Sri Lanka Navy museum presenting the island's maritime and naval history in a colonial-era building.",
    fullDescription:
      "The Naval and Maritime Museum in Trincomalee is run by the Sri Lanka Navy and presents exhibits on Sri Lanka's maritime history, naval traditions and the harbour's strategic past. It is housed in a restored colonial-era building in town and is a good indoor option on a hot or rainy afternoon.",
    tags: ["history", "culture", "family"],
    thingsToDo: ["Explore maritime history exhibits", "See ship models and artefacts", "Indoor stop on a hot afternoon"],
    estimatedVisitDuration: "45–60 minutes",
    visitMinutes: 50,
    bestSeason: "Year-round; a good rainy-day option.",
    accessibilityInfo: "Ground-floor galleries are mostly level; check upper-floor access on arrival.",
    familyFriendly: true,
    culturalInformation: "Follow museum photography rules.",
    travelTips: "Verify opening days and hours before visiting.",
    howToGetThere: "In Trincomalee town, a short tuk-tuk ride from the bus stand.",
    popularity: 40,
    ta: { name: "கடற்படை மற்றும் கடல்சார் அருங்காட்சியகம்", description: "இலங்கையின் கடல்சார் மற்றும் கடற்படை வரலாற்றை காலனித்துவ காலக் கட்டடத்தில் காட்சிப்படுத்தும் அருங்காட்சியகம்." },
    si: { name: "නාවික හා සමුද්‍රීය කෞතුකාගාරය", description: "ශ්‍රී ලංකාවේ සමුද්‍රීය හා නාවික ඉතිහාසය යටත්විජිත යුගයේ ගොඩනැගිල්ලක ප්‍රදර්ශනය කරන කෞතුකාගාරය." },
  },
  {
    slug: "sampur",
    name: "Sampur and surrounding coast",
    category: "nature",
    address: "Sampur, south of Koddiyar Bay, Trincomalee District",
    latitude: 8.49,
    longitude: 81.31,
    description: "Coastal area across Koddiyar Bay. Draft entry — awaiting verified tourism information before publishing.",
    fullDescription:
      "Draft placeholder. Add verified information about visitor access, facilities and points of interest in Sampur and nearby nature areas before changing the status. This entry is hidden from public pages while it is a draft.",
    tags: ["nature"],
    thingsToDo: [],
    estimatedVisitDuration: "To be confirmed",
    visitMinutes: 0,
    bestSeason: "To be confirmed",
    accessibilityInfo: "To be confirmed",
    familyFriendly: true,
    travelTips: "To be confirmed",
    howToGetThere: "To be confirmed",
    popularity: 0,
    status: "DRAFT",
    ta: { name: "சம்பூர்", description: "வரைவு — சரிபார்க்கப்பட்ட தகவல்கள் காத்திருக்கின்றன." },
    si: { name: "සාම්පූර්", description: "කෙටුම්පත — සත්‍යාපිත තොරතුරු බලාපොරොත්තුවෙන්." },
  },
  // ——— Explore Sri Lanka ———
  {
    slug: "sigiriya-rock-fortress",
    name: "Sigiriya Rock Fortress",
    category: "historical-sites",
    region: "Matale",
    address: "Sigiriya, Matale District",
    latitude: 7.957,
    longitude: 80.7603,
    description: "A UNESCO World Heritage rock fortress and palace complex from the 5th century, with famous frescoes and the Lion Gate.",
    fullDescription:
      "Sigiriya is an ancient rock fortress associated with King Kashyapa in the 5th century CE. Its water gardens, mirror wall, frescoes and the giant lion's-paw gateway make it one of Sri Lanka's most iconic sites and a UNESCO World Heritage Site.",
    tags: ["history", "culture", "adventure", "photography"],
    thingsToDo: ["Climb to the summit", "See the frescoes and Mirror Wall", "Walk the water gardens"],
    estimatedVisitDuration: "3–4 hours",
    visitMinutes: 210,
    bestSeason: "Year-round; start early to avoid heat and crowds.",
    accessibilityInfo: "A steep climb with many steps and exposed stairways — not suitable for people with mobility limitations or a fear of heights.",
    familyFriendly: true,
    travelTips: "Start at opening time, carry water and wear good shoes. Confirm ticket prices and hours with official sources.",
    howToGetThere: "Roughly 2.5–3 hours by road from Trincomalee via Habarana.",
    popularity: 60,
    ta: { name: "சீகிரியா பாறைக் கோட்டை", description: "5ஆம் நூற்றாண்டைச் சேர்ந்த, ஓவியங்களுக்கும் சிங்க வாயிலுக்கும் புகழ்பெற்ற யுனெஸ்கோ உலக மரபுரிமைப் பாறைக் கோட்டை." },
    si: { name: "සීගිරිය පර්වත බලකොටුව", description: "සිතුවම් සහ සිංහ දොරටුව සඳහා ප්‍රසිද්ධ, 5 වන සියවසට අයත් යුනෙස්කෝ ලෝක උරුම පර්වත බලකොටුව." },
  },
  {
    slug: "polonnaruwa-ancient-city",
    name: "Polonnaruwa Ancient City",
    category: "historical-sites",
    region: "Polonnaruwa",
    address: "Polonnaruwa",
    latitude: 7.9403,
    longitude: 81.0188,
    description: "The medieval royal capital of Sri Lanka, a UNESCO World Heritage Site with palaces, stupas and the Gal Vihara statues.",
    fullDescription:
      "Polonnaruwa served as a royal capital of Sri Lanka in the medieval period. Its well-preserved ruins — including royal palaces, temples, stupas and the rock-cut Buddha images of Gal Vihara — are a UNESCO World Heritage Site and easily explored by bicycle.",
    tags: ["history", "culture", "temples", "photography"],
    thingsToDo: ["Cycle around the ruins", "See Gal Vihara", "Visit the archaeological museum"],
    estimatedVisitDuration: "Half day",
    visitMinutes: 240,
    bestSeason: "Year-round; early morning or late afternoon.",
    accessibilityInfo: "Large, spread-out site; mostly flat but with long distances between monuments.",
    familyFriendly: true,
    culturalInformation: "Remove shoes and hats at sacred structures; do not pose with your back to Buddha statues.",
    travelTips: "Rent a bicycle or hire a tuk-tuk. Confirm tickets and hours with official sources.",
    howToGetThere: "Roughly 2–2.5 hours by road from Trincomalee.",
    popularity: 55,
    ta: { name: "பொலன்னறுவை பண்டைய நகரம்", description: "அரண்மனைகள், தூபிகள் மற்றும் கல் விகாரைச் சிலைகள் கொண்ட இடைக்காலத் தலைநகரம்; யுனெஸ்கோ உலக மரபுரிமைத் தளம்." },
    si: { name: "පොළොන්නරුව පුරාණ නගරය", description: "මාළිගා, ස්තූප සහ ගල් විහාර පිළිම සහිත මධ්‍යකාලීන රාජධානිය; යුනෙස්කෝ ලෝක උරුමයකි." },
  },
  {
    slug: "temple-of-the-tooth-kandy",
    name: "Temple of the Sacred Tooth Relic",
    category: "religious-places",
    region: "Kandy",
    address: "Sri Dalada Veediya, Kandy",
    latitude: 7.2936,
    longitude: 80.6413,
    description: "Sri Dalada Maligawa in Kandy houses the relic of the tooth of the Buddha — part of the Sacred City of Kandy UNESCO site.",
    fullDescription:
      "Sri Dalada Maligawa is one of the most sacred places of worship in the Buddhist world. It stands beside Kandy Lake within the royal palace complex of the former Kingdom of Kandy, which is part of the Sacred City of Kandy UNESCO World Heritage Site.",
    tags: ["temples", "culture", "history"],
    thingsToDo: ["Attend a puja (verify times)", "Walk around Kandy Lake", "Visit the palace complex museums"],
    estimatedVisitDuration: "1.5–2 hours",
    visitMinutes: 100,
    bestSeason: "Year-round. The Esala Perahera festival is usually in July/August — verify dates.",
    accessibilityInfo: "Some steps; footwear must be removed; crowded during pujas.",
    familyFriendly: true,
    culturalInformation: "Wear modest, preferably white clothing covering shoulders and knees. Security checks apply.",
    travelTips: "Go early or at puja times for the atmosphere. Confirm ticket prices and hours with official sources.",
    howToGetThere: "Roughly 4–5 hours by road from Trincomalee.",
    popularity: 58,
    ta: { name: "தலதா மாளிகை (புனித தந்த தாது ஆலயம்)", description: "புத்தரின் புனித தந்த தாதுவை கொண்ட கண்டி ஆலயம்; யுனெஸ்கோ புனித நகரத்தின் ஒரு பகுதி." },
    si: { name: "ශ්‍රී දළදා මාළිගාව", description: "බුදුන් වහන්සේගේ දන්ත ධාතූන් වහන්සේ තැන්පත් මහනුවර දළදා මාළිගාව; යුනෙස්කෝ ශුද්ධ නගරයේ කොටසකි." },
  },
  {
    slug: "galle-fort",
    name: "Galle Fort",
    category: "historical-sites",
    region: "Galle",
    address: "Galle Fort, Galle",
    latitude: 6.0267,
    longitude: 80.217,
    description: "A UNESCO-listed fortified old town on the south coast, with ramparts, lighthouse, cafés and colonial streets.",
    fullDescription:
      "Galle Fort, first built by the Portuguese and extensively fortified by the Dutch, is a living walled town listed by UNESCO as the Old Town of Galle and its Fortifications. Its ramparts, lighthouse and narrow streets of boutiques and cafés make it a favourite sunset walk.",
    tags: ["history", "culture", "photography", "food"],
    thingsToDo: ["Walk the ramparts at sunset", "See the lighthouse", "Browse boutiques and cafés"],
    estimatedVisitDuration: "Half day",
    visitMinutes: 180,
    bestSeason: "Generally best December–April on the south-west coast.",
    accessibilityInfo: "Mostly flat streets; ramparts have uneven surfaces.",
    familyFriendly: true,
    travelTips: "Late afternoon is cooler and best for photos.",
    howToGetThere: "On the south coast — a long journey from Trincomalee (about 7+ hours by road).",
    popularity: 52,
    ta: { name: "காலி கோட்டை", description: "அரண்கள், கலங்கரை விளக்கம் மற்றும் காலனித்துவ வீதிகள் கொண்ட யுனெஸ்கோ பட்டியலிடப்பட்ட பழைய நகரம்." },
    si: { name: "ගාලු කොටුව", description: "බලකොටු පවුරු, ප්‍රදීපාගාරය සහ යටත්විජිත වීදි සහිත යුනෙස්කෝ ලැයිස්තුගත පැරණි නගරය." },
  },
  {
    slug: "nine-arch-bridge-ella",
    name: "Nine Arch Bridge, Ella",
    category: "photography-spots",
    region: "Badulla",
    address: "Demodara, near Ella, Badulla District",
    latitude: 6.8768,
    longitude: 81.0608,
    description: "An iconic colonial-era railway viaduct set among tea-covered hills near Ella.",
    fullDescription:
      "The Nine Arch Bridge is a stone-and-brick railway viaduct built during the British colonial period, surrounded by jungle and tea plantations near Ella. Watching a train cross is one of the most photographed moments in the hill country.",
    tags: ["photography", "nature", "adventure"],
    thingsToDo: ["Watch a train cross (check timetables)", "Hike from Ella town", "Tea-country views"],
    estimatedVisitDuration: "1–2 hours",
    visitMinutes: 90,
    bestSeason: "Drier months are generally more comfortable; mist and rain are common in the hills.",
    accessibilityInfo: "Reached by walking trails with slopes and steps.",
    familyFriendly: true,
    travelTips: "Never walk on the tracks when a train is due. Check train times locally.",
    howToGetThere: "Short tuk-tuk ride or walk from Ella town; Ella is a long road trip from Trincomalee.",
    popularity: 50,
    ta: { name: "ஒன்பது வளைவுப் பாலம், எல்ல", description: "எல்ல அருகே தேயிலை மலைகளுக்கிடையே அமைந்த புகழ்பெற்ற காலனித்துவ காலத் தொடருந்துப் பாலம்." },
    si: { name: "නවඅරුක්කු පාලම, ඇල්ල", description: "ඇල්ල අසල තේ වතු කඳු අතර පිහිටි යටත්විජිත යුගයේ සුප්‍රසිද්ධ දුම්රිය පාලම." },
  },
  {
    slug: "yala-national-park",
    name: "Yala National Park",
    category: "wildlife",
    region: "Hambantota",
    address: "Yala, Hambantota / Monaragala Districts",
    latitude: 6.37,
    longitude: 81.5,
    description: "Sri Lanka's best-known wildlife park, famous for leopards, elephants, sloth bears and birdlife.",
    fullDescription:
      "Yala National Park in the south-east is renowned for having one of the highest leopard densities in the world, along with elephants, sloth bears, crocodiles and abundant birdlife. Visits are by registered safari jeep with park rules enforced by the Department of Wildlife Conservation.",
    tags: ["wildlife", "nature", "adventure", "photography"],
    thingsToDo: ["Morning or afternoon jeep safari", "Leopard and elephant spotting", "Birdwatching"],
    estimatedVisitDuration: "Half day",
    visitMinutes: 240,
    bestSeason: "Parts of the park may close for some weeks in the dry season (often around September–October) — verify before booking.",
    accessibilityInfo: "Jeep safaris on rough tracks; not suitable for some back conditions.",
    familyFriendly: true,
    culturalInformation: "Stay in the vehicle, keep noise low and never feed animals.",
    travelTips: "Use registered safari operators. Confirm park opening and fees with official sources.",
    howToGetThere: "In the south-east — a long road trip from Trincomalee.",
    popularity: 54,
    ta: { name: "யால தேசிய பூங்கா", description: "சிறுத்தைகள், யானைகள், கரடிகள் மற்றும் பறவைகளுக்குப் புகழ்பெற்ற இலங்கையின் பிரபல வனவிலங்குப் பூங்கா." },
    si: { name: "යාල ජාතික වනෝද්‍යානය", description: "කොටියන්, අලි, වලසුන් සහ කුරුල්ලන් සඳහා ප්‍රසිද්ධ ශ්‍රී ලංකාවේ ජනප්‍රියම වනජීවී උද්‍යානය." },
  },
];

async function main() {
  console.log("Seeding categories…");
  const catIds = new Map<string, string>();
  for (const [i, c] of categories.entries()) {
    const row = await db.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, nameTa: c.nameTa, nameSi: c.nameSi, icon: c.icon, description: c.description, sortOrder: i },
      create: { ...c, sortOrder: i },
    });
    catIds.set(c.slug, row.id);
  }

  console.log("Seeding destinations…");
  for (const d of destinations) {
    const { ta, si, category, status, region, ...rest } = d;
    const data = {
      ...rest,
      region: region ?? "Trincomalee",
      categoryId: catIds.get(category)!,
      featured: d.featured ?? false,
      verificationStatus: status ?? ("PENDING_VERIFICATION" as const),
      mapsUrl: `https://www.google.com/maps/search/?api=1&query=${d.latitude},${d.longitude}`,
      imageUrl: null,
      gallery: [],
    };
    // Don't overwrite admin edits on re-seed: only create if missing.
    const existing = await db.destination.findUnique({ where: { slug: d.slug }, select: { id: true } });
    const dest = existing ?? (await db.destination.create({ data }));
    for (const [language, tr] of [["ta", ta], ["si", si]] as const) {
      await db.destinationTranslation.upsert({
        where: { destinationId_language: { destinationId: dest.id, language } },
        update: {},
        create: { destinationId: dest.id, language, localizedName: tr.name, localizedDescription: tr.description, reviewed: false },
      });
    }
  }

  const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    if (password.length < 8) throw new Error("ADMIN_PASSWORD must be at least 8 characters");
    const existing = await db.user.findUnique({ where: { email } });
    if (!existing) {
      await db.user.create({ data: { email, name: "Administrator", role: "ADMIN", passwordHash: await bcrypt.hash(password, 12) } });
      console.log(`Created admin user ${email}`);
    } else if (existing.role !== "ADMIN") {
      await db.user.update({ where: { email }, data: { role: "ADMIN" } });
      console.log(`Promoted ${email} to ADMIN`);
    }
  } else {
    console.log("ADMIN_EMAIL / ADMIN_PASSWORD not set — skipping admin user.");
  }
  console.log(`Done: ${categories.length} categories, ${destinations.length} destinations.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
