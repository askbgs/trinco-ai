type L = { en: string; ta: string; si: string };
export type QuizQuestion = { id: string; q: L; options: L[]; answer: number; explain: L };

/** Curated question bank (facts reviewed against the seeded destination content). */
export const QUIZ: QuizQuestion[] = [
  {
    id: "koneswaram-deity",
    q: { en: "Koneswaram Temple on Swami Rock is dedicated to which deity?", ta: "சுவாமி மலையிலுள்ள திருக்கோணேஸ்வரம் ஆலயம் எந்தக் கடவுளுக்கு உரியது?", si: "ස්වාමි පර්වතයේ කෝනේශ්වරම් කෝවිල කැප කර ඇත්තේ කුමන දෙවියන්ටද?" },
    options: [
      { en: "Lord Shiva", ta: "சிவபெருமான்", si: "ශිව දෙවියන්" },
      { en: "Lord Ganesha", ta: "விநாயகர்", si: "ගණ දෙවියන්" },
      { en: "Lord Murugan", ta: "முருகன்", si: "කතරගම දෙවියන් (මුරුගන්)" },
      { en: "Goddess Lakshmi", ta: "லட்சுமி", si: "ලක්ෂ්මී දේවිය" },
    ],
    answer: 0,
    explain: { en: "Koneswaram is a major Shiva temple and one of the Pancha Ishwarams of Sri Lanka.", ta: "திருக்கோணேஸ்வரம் இலங்கையின் பஞ்ச ஈஸ்வரங்களில் ஒன்றான முக்கிய சிவாலயம்.", si: "කෝනේශ්වරම් ශ්‍රී ලංකාවේ පංච ඊශ්වරම් අතරින් එකක් වන ප්‍රධාන ශිව කෝවිලකි." },
  },
  {
    id: "pigeon-departure",
    q: { en: "Boats to Pigeon Island National Park usually leave from which beach?", ta: "புறா தீவு தேசிய பூங்காவுக்கான படகுகள் பொதுவாக எந்தக் கடற்கரையிலிருந்து புறப்படுகின்றன?", si: "පරෙවි දූපත් ජාතික වනෝද්‍යානයට බෝට්ටු සාමාන්‍යයෙන් පිටත් වන්නේ කුමන වෙරළෙන්ද?" },
    options: [
      { en: "Marble Beach", ta: "மார்பிள் கடற்கரை", si: "මාබල් වෙරළ" },
      { en: "Nilaveli Beach", ta: "நிலாவெளி கடற்கரை", si: "නිලාවේලි වෙරළ" },
      { en: "Dutch Bay", ta: "டச்சு விரிகுடா", si: "ලන්දේසි බොක්ක" },
      { en: "Arugam Bay", ta: "அறுகம் குடா", si: "ආරුගම් බොක්ක" },
    ],
    answer: 1,
    explain: { en: "Pigeon Island lies a short boat ride off Nilaveli Beach.", ta: "புறா தீவு நிலாவெளி கடற்கரையிலிருந்து குறுகிய படகுப் பயண தூரத்தில் உள்ளது.", si: "පරෙවි දූපත නිලාවේලි වෙරළේ සිට කෙටි බෝට්ටු ගමනක් දුරින් පිහිටා ඇත." },
  },
  {
    id: "kanniya-wells",
    q: { en: "How many hot-spring wells are there at Kanniya?", ta: "கன்னியாவில் எத்தனை வெந்நீர்க் கிணறுகள் உள்ளன?", si: "කන්නියා හි උණු දිය ළිං කීයක් තිබේද?" },
    options: [
      { en: "Three", ta: "மூன்று", si: "තුනක්" },
      { en: "Five", ta: "ஐந்து", si: "පහක්" },
      { en: "Seven", ta: "ஏழு", si: "හතක්" },
      { en: "Twelve", ta: "பன்னிரண்டு", si: "දොළහක්" },
    ],
    answer: 2,
    explain: { en: "Kanniya has seven wells, each said to have a slightly different temperature.", ta: "கன்னியாவில் ஏழு கிணறுகள் உள்ளன; ஒவ்வொன்றும் சற்று வேறுபட்ட வெப்பநிலை கொண்டதாகக் கூறப்படுகிறது.", si: "කන්නියා හි ළිං හතක් ඇති අතර, ඒ සෑම එකක්ම තරමක් වෙනස් උෂ්ණත්වයක් ඇතැයි කියනු ලැබේ." },
  },
  {
    id: "fort-builders",
    q: { en: "Which colonial power first built a fort on the Fort Frederick headland?", ta: "பிரெட்ரிக் கோட்டைப் பகுதியில் முதன்முதலில் கோட்டை கட்டிய காலனித்துவ சக்தி எது?", si: "ෆෙඩ්රික් බලකොටු අග්‍රයේ ප්‍රථම වරට බලකොටුවක් ඉදිකළ යටත්විජිත බලවතා කවුද?" },
    options: [
      { en: "The British", ta: "பிரித்தானியர்", si: "බ්‍රිතාන්‍යයන්" },
      { en: "The Dutch", ta: "ஒல்லாந்தர்", si: "ලන්දේසීන්" },
      { en: "The French", ta: "பிரெஞ்சுக்காரர்", si: "ප්‍රංශ ජාතිකයන්" },
      { en: "The Portuguese", ta: "போர்த்துக்கேயர்", si: "පෘතුගීසීන්" },
    ],
    answer: 3,
    explain: { en: "The Portuguese first fortified the site in the early 17th century; the Dutch and British held it later.", ta: "17ஆம் நூற்றாண்டின் தொடக்கத்தில் போர்த்துக்கேயர் முதலில் கோட்டை அமைத்தனர்; பின்னர் ஒல்லாந்தரும் பிரித்தானியரும் ஆண்டனர்.", si: "17 වන සියවසේ මුල පෘතුගීසීන් ප්‍රථමයෙන් බලකොටුව ඉදිකළ අතර පසුව ලන්දේසි හා බ්‍රිතාන්‍යයන් එය පාලනය කළහ." },
  },
  {
    id: "harbour",
    q: { en: "Trincomalee Harbour is best known as…", ta: "திருகோணமலை துறைமுகம் எதற்காக மிகவும் அறியப்படுகிறது?", si: "ත්‍රිකුණාමලය වරාය වඩාත් ප්‍රසිද්ධ වන්නේ…" },
    options: [
      { en: "One of the world's largest natural deep-water harbours", ta: "உலகின் மிகப்பெரிய இயற்கை ஆழ்கடல் துறைமுகங்களில் ஒன்று", si: "ලොව විශාලතම ස්වභාවික ගැඹුරු මුහුදු වරායන්ගෙන් එකක් ලෙස" },
      { en: "Sri Lanka's only river port", ta: "இலங்கையின் ஒரே ஆற்றுத் துறைமுகம்", si: "ශ්‍රී ලංකාවේ එකම ගංගා වරාය ලෙස" },
      { en: "A man-made lagoon", ta: "மனிதனால் உருவாக்கப்பட்ட களப்பு", si: "මිනිසා විසින් සෑදූ කලපුවක් ලෙස" },
      { en: "A freshwater lake", ta: "நன்னீர் ஏரி", si: "මිරිදිය විලක් ලෙස" },
    ],
    answer: 0,
    explain: { en: "Its deep, sheltered natural harbour has been strategically important for centuries.", ta: "அதன் ஆழமான, பாதுகாப்பான இயற்கைத் துறைமுகம் நூற்றாண்டுகளாக முக்கியத்துவம் வாய்ந்தது.", si: "එහි ගැඹුරු, ආරක්ෂිත ස්වභාවික වරාය සියවස් ගණනාවක් තිස්සේ උපායමාර්ගිකව වැදගත් වී ඇත." },
  },
  {
    id: "temple-etiquette",
    q: { en: "What should visitors do before entering a Hindu kovil or Buddhist temple?", ta: "இந்து ஆலயம் அல்லது பௌத்த விகாரைக்குள் நுழைவதற்கு முன் என்ன செய்ய வேண்டும்?", si: "හින්දු කෝවිලකට හෝ බෞද්ධ විහාරයකට ඇතුළු වීමට පෙර අමුත්තන් කළ යුත්තේ කුමක්ද?" },
    options: [
      { en: "Put on sunglasses", ta: "சூரியக் கண்ணாடி அணிதல்", si: "අව් කණ්ණාඩි පැළඳීම" },
      { en: "Remove footwear and dress modestly", ta: "காலணிகளைக் கழற்றி, அடக்கமாக உடை அணிதல்", si: "පාවහන් ගලවා විනීතව ඇඳ පැළඳ සිටීම" },
      { en: "Bring food for the monkeys", ta: "குரங்குகளுக்கு உணவு கொண்டு வருதல்", si: "වඳුරන්ට කෑම ගෙන ඒම" },
      { en: "Play music", ta: "இசை ஒலிக்கச் செய்தல்", si: "සංගීතය වාදනය කිරීම" },
    ],
    answer: 1,
    explain: { en: "Footwear off, shoulders and knees covered — and ask before photographing worshippers.", ta: "காலணிகளைக் கழற்றி, தோள்களையும் முழங்கால்களையும் மூடி உடை அணியுங்கள்; வழிபடுவோரைப் படம் எடுக்கும் முன் அனுமதி கேளுங்கள்.", si: "පාවහන් ගලවන්න, උරහිස් හා දණහිස් වසා ගන්න — වන්දනාකරුවන් ඡායාරූපගත කිරීමට පෙර අවසර ගන්න." },
  },
  {
    id: "province",
    q: { en: "Trincomalee is in which province of Sri Lanka?", ta: "திருகோணமலை இலங்கையின் எந்த மாகாணத்தில் உள்ளது?", si: "ත්‍රිකුණාමලය ශ්‍රී ලංකාවේ කුමන පළාතේද?" },
    options: [
      { en: "Northern Province", ta: "வட மாகாணம்", si: "උතුරු පළාත" },
      { en: "Central Province", ta: "மத்திய மாகாணம்", si: "මධ්‍යම පළාත" },
      { en: "Eastern Province", ta: "கிழக்கு மாகாணம்", si: "නැගෙනහිර පළාත" },
      { en: "Southern Province", ta: "தென் மாகாணம்", si: "දකුණු පළාත" },
    ],
    answer: 2,
    explain: { en: "Trincomalee is in the Eastern Province, on the island's north-east coast.", ta: "திருகோணமலை தீவின் வடகிழக்குக் கரையில், கிழக்கு மாகாணத்தில் உள்ளது.", si: "ත්‍රිකුණාමලය දිවයිනේ ඊසාන දිග වෙරළේ, නැගෙනහිර පළාතේ පිහිටා ඇත." },
  },
  {
    id: "sigiriya",
    q: { en: "Which UNESCO World Heritage Site is a 5th-century rock fortress?", ta: "5ஆம் நூற்றாண்டைச் சேர்ந்த பாறைக் கோட்டையான யுனெஸ்கோ உலக மரபுரிமைத் தளம் எது?", si: "5 වන සියවසේ පර්වත බලකොටුවක් වන යුනෙස්කෝ ලෝක උරුම ස්ථානය කුමක්ද?" },
    options: [
      { en: "Galle Fort", ta: "காலி கோட்டை", si: "ගාලු කොටුව" },
      { en: "Sigiriya", ta: "சீகிரியா", si: "සීගිරිය" },
      { en: "Fort Frederick", ta: "பிரெட்ரிக் கோட்டை", si: "ෆෙඩ්රික් බලකොටුව" },
      { en: "Adam's Peak", ta: "சிவனொளிபாதமலை", si: "ශ්‍රී පාදය" },
    ],
    answer: 1,
    explain: { en: "Sigiriya is associated with King Kashyapa in the 5th century CE.", ta: "சீகிரியா கி.பி. 5ஆம் நூற்றாண்டில் காசியப்ப மன்னனுடன் தொடர்புடையது.", si: "සීගිරිය ක්‍රි.ව. 5 වන සියවසේ කාශ්‍යප රජු සමඟ සම්බන්ධ වේ." },
  },
  {
    id: "reef-rules",
    q: { en: "While snorkelling at Pigeon Island you should…", ta: "புறா தீவில் ஸ்நோர்கலிங் செய்யும் போது நீங்கள்…", si: "පරෙවි දූපතේ ස්නෝකලිං කරන විට ඔබ…" },
    options: [
      { en: "Stand on the coral to rest", ta: "ஓய்வெடுக்க பவளப்பாறையின் மீது நிற்க வேண்டும்", si: "විවේක ගැනීමට කොරල් මත සිටගත යුතුය" },
      { en: "Collect shells as souvenirs", ta: "நினைவுப் பொருளாகச் சிப்பிகளைச் சேகரிக்க வேண்டும்", si: "සිහිවටන ලෙස බෙලි කටු එකතු කළ යුතුය" },
      { en: "Never touch or stand on coral and marine life", ta: "பவளப்பாறைகளையும் கடல் உயிரினங்களையும் ஒருபோதும் தொடவோ மிதிக்கவோ கூடாது", si: "කොරල් හා සමුද්‍ර ජීවීන් කිසිවිටෙක ස්පර්ශ නොකළ යුතුය, මත නොසිටිය යුතුය" },
      { en: "Feed the fish bread", ta: "மீன்களுக்கு ரொட்டி கொடுக்க வேண்டும்", si: "මසුන්ට පාන් කැවිය යුතුය" },
    ],
    answer: 2,
    explain: { en: "It's a protected marine park — touching, standing on or collecting anything damages the reef.", ta: "இது பாதுகாக்கப்பட்ட கடல் பூங்கா — எதையும் தொடுவதோ மிதிப்பதோ சேகரிப்பதோ பவளப்பாறையைச் சேதப்படுத்தும்.", si: "මෙය ආරක්ෂිත සමුද්‍ර උද්‍යානයකි — ස්පර්ශ කිරීම, මත සිටීම හෝ එකතු කිරීම කොරල් පරයට හානි කරයි." },
  },
  {
    id: "east-season",
    q: { en: "On the east coast, seas are generally calmest during…", ta: "கிழக்குக் கரையில் கடல் பொதுவாக அமைதியாக இருப்பது…", si: "නැගෙනහිර වෙරළේ මුහුද සාමාන්‍යයෙන් වඩාත් සන්සුන් වන්නේ…" },
    options: [
      { en: "Roughly April to September", ta: "ஏறக்குறைய ஏப்ரல் முதல் செப்டம்பர் வரை", si: "දළ වශයෙන් අප්‍රේල් සිට සැප්තැම්බර් දක්වා" },
      { en: "Roughly November to January", ta: "ஏறக்குறைய நவம்பர் முதல் ஜனவரி வரை", si: "දළ වශයෙන් නොවැම්බර් සිට ජනවාරි දක්වා" },
      { en: "Only in December", ta: "டிசம்பரில் மட்டும்", si: "දෙසැම්බරයේ පමණි" },
      { en: "It never changes", ta: "இது ஒருபோதும் மாறாது", si: "එය කිසිදා වෙනස් නොවේ" },
    ],
    answer: 0,
    explain: { en: "The north-east monsoon (about November–February) brings rain and rough seas to the east coast.", ta: "வடகிழக்குப் பருவக்காற்று (ஏறக்குறைய நவம்பர்–பெப்ரவரி) கிழக்குக் கரைக்கு மழையையும் கொந்தளிப்பான கடலையும் கொண்டுவருகிறது.", si: "ඊසාන දිග මෝසම (දළ වශයෙන් නොවැම්බර්–පෙබරවාරි) නැගෙනහිර වෙරළට වැසි හා රළු මුහුදක් ගෙන එයි." },
  },
];
