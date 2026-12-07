/**
 * Lightweight, zero-dependency 100% client-side Roman -> Devanagari Hindi
 * phonetic transliteration engine for SarkariFormat.
 */

const COMMON_NAME_MAP = {
  amit: "अमित",
  rohan: "रोहन",
  suresh: "सुरेश",
  yadav: "यादव",
  sharma: "शर्मा",
  kumar: "कुमार",
  kumari: "कुमारी",
  rahul: "राहुल",
  sonu: "सोनू",
  priya: "प्रिया",
  verma: "वर्मा",
  singh: "सिंह",
  gupta: "गुप्ता",
  mishra: "मिश्रा",
  tiwari: "तिवारी",
  pandey: "पांडेय",
  dubey: "दुबे",
  shukla: "शुक्ला",
  patel: "पटेल",
  chauhan: "चौहान",
  thakur: "ठाकुर",
  rajput: "राजपूत",
  ankit: "अंकित",
  rohit: "रोहित",
  mohit: "मोहित",
  vikas: "विकास",
  vikash: "विकाश",
  akash: "आकाश",
  deepak: "दीपक",
  manish: "मनीष",
  ramesh: "रमेश",
  mahesh: "महेश",
  rajesh: "राजेश",
  ravi: "रवि",
  vijay: "विजय",
  ajay: "अजय",
  sanjay: "संजय",
  pooja: "पूजा",
  puja: "पूजा",
  neha: "नेहा",
  anjali: "अंजलि",
  shivam: "शिवम",
  sachin: "सचिन",
  arjun: "अर्जुन",
  nisha: "निशा",
  sunita: "सुनीता",
  anita: "अनीता",
  devi: "देवी",
  prasad: "प्रसाद",
  lal: "लाल",
  shri: "श्री",
  sri: "श्री",
};

// Independent vowels (used at word start or after another vowel)
// Ordered longest-first; case-sensitive uppercase tokens checked before lowercased match
const INDEPENDENT_VOWELS = [
  ["aa", "आ"],
  ["ai", "ऐ"],
  ["au", "औ"],
  ["ee", "ई"],
  ["oo", "ऊ"],
  ["ri", "ऋ"],
  ["A", "आ"],
  ["I", "ई"],
  ["U", "ऊ"],
  ["R", "ऋ"],
  ["a", "अ"],
  ["i", "इ"],
  ["u", "उ"],
  ["e", "ए"],
  ["o", "ओ"],
];

// Dependent vowel matras (used after a consonant)
const DEPENDENT_MATRAS = [
  ["aa", "ा"],
  ["ai", "ै"],
  ["au", "ौ"],
  ["ee", "ी"],
  ["oo", "ू"],
  ["ri", "ृ"],
  ["A", "ा"],
  ["I", "ी"],
  ["U", "ू"],
  ["R", "ृ"],
  ["a", ""], // implicit schwa
  ["i", "ि"],
  ["u", "ु"],
  ["e", "े"],
  ["o", "ो"],
];

// Consonants ordered longest-first
const CONSONANTS = [
  ["ksh", "क्ष"],
  ["chh", "छ"],
  ["shh", "ष"],
  ["kh", "ख"],
  ["gh", "घ"],
  ["ch", "च"],
  ["jh", "झ"],
  ["th", "थ"],
  ["dh", "ध"],
  ["ph", "फ"],
  ["bh", "भ"],
  ["sh", "श"],
  ["gy", "ज्ञ"],
  ["tr", "त्र"],
  ["T", "ट"],
  ["D", "ड"],
  ["N", "ण"],
  ["S", "ष"],
  ["k", "क"],
  ["g", "ग"],
  ["c", "च"],
  ["j", "ज"],
  ["t", "त"],
  ["d", "द"],
  ["n", "न"],
  ["p", "प"],
  ["f", "फ"],
  ["b", "ब"],
  ["m", "म"],
  ["y", "य"],
  ["r", "र"],
  ["l", "ल"],
  ["v", "व"],
  ["w", "व"],
  ["s", "स"],
  ["h", "ह"],
  ["z", "ज़"],
  ["q", "क़"],
];

function matchPrefix(str, idx, table) {
  for (const [token, dev] of table) {
    // Uppercase tokens match exact case; lowercase tokens match case-insensitively
    const isUpperToken = token === token.toUpperCase() && token !== token.toLowerCase();
    if (isUpperToken) {
      if (str.startsWith(token, idx)) {
        return { token, dev };
      }
    } else if (str.slice(idx, idx + token.length).toLowerCase() === token) {
      return { token, dev };
    }
  }
  return null;
}

function isConsonantStart(str, idx) {
  return Boolean(matchPrefix(str, idx, CONSONANTS));
}

function applyRuleEngine(word, { trailingAAsAa = true } = {}) {
  let out = "";
  let i = 0;

  while (i < word.length) {
    const ch = word[i];
    if (ch === ".") {
      out += "।";
      i += 1;
      continue;
    }

    // Word-initial 'ri' / 'R' maps to independent vowel ऋ (e.g., rishi -> ऋशि)
    if (i === 0 && (word.slice(0, 2).toLowerCase() === "ri" || word[0] === "R")) {
      const len = word.slice(0, 2).toLowerCase() === "ri" ? 2 : 1;
      out += "ऋ";
      i += len;
      continue;
    }

    // 1. Check consonant
    const cMatch = matchPrefix(word, i, CONSONANTS);
    if (cMatch) {
      i += cMatch.token.length;

      // Check anusvara shortcut: vowel + n/m before consonant handled after vowel below;
      // here look ahead for dependent vowel matra
      const vMatch = matchPrefix(word, i, DEPENDENT_MATRAS);
      if (vMatch) {
        const afterVowelIdx = i + vMatch.token.length;

        // Trailing single 'a' in Indian names (e.g., sharma -> शर्मा, verma -> वर्मा)
        if (
          trailingAAsAa &&
          vMatch.token === "a" &&
          afterVowelIdx === word.length
        ) {
          out += cMatch.dev + "ा";
        } else {
          out += cMatch.dev + vMatch.dev;
        }
        i = afterVowelIdx;

        // Check 'an'/'am' nasalization before another consonant (e.g., ankit, chandan, sanjay)
        if (
          (vMatch.token === "a" || vMatch.token === "i" || vMatch.token === "u") &&
          i < word.length &&
          (word[i].toLowerCase() === "n" || word[i].toLowerCase() === "m") &&
          i + 1 < word.length &&
          isConsonantStart(word, i + 1) &&
          !(word[i].toLowerCase() === "n" && word[i + 1].toLowerCase() === "y")
        ) {
          // Only apply anusvara for 'n' before non-nasal stops or 'm' before labials when not a clear 'n'/'m' syllable
          const nextChar = word[i + 1].toLowerCase();
          if (
            (word[i].toLowerCase() === "n" && "kgcjtdpbsh".includes(nextChar)) ||
            (word[i].toLowerCase() === "m" && "pb".includes(nextChar))
          ) {
            out += "ं";
            i += 1;
          }
        }
      } else if (i < word.length && /[a-zA-Z]/.test(word[i])) {
        // Consonant followed directly by another consonant -> add halant/virama
        out += cMatch.dev + "्";
      } else {
        out += cMatch.dev;
      }
      continue;
    }

    // 2. Check independent vowel (word start or post-vowel)
    const ivMatch = matchPrefix(word, i, INDEPENDENT_VOWELS);
    if (ivMatch) {
      out += ivMatch.dev;
      i += ivMatch.token.length;

      // Handle word-initial 'an'/'am' before a consonant (e.g., ankit -> अंकित, amber -> अंबर)
      if (
        (ivMatch.token === "a" || ivMatch.token === "A") &&
        i < word.length &&
        (word[i].toLowerCase() === "n" || word[i].toLowerCase() === "m") &&
        i + 1 < word.length &&
        isConsonantStart(word, i + 1)
      ) {
        const nextChar = word[i + 1].toLowerCase();
        if (
          (word[i].toLowerCase() === "n" && "kgcjtdpbsh".includes(nextChar)) ||
          (word[i].toLowerCase() === "m" && "pb".includes(nextChar))
        ) {
          out += "ं";
          i += 1;
        }
      }
      continue;
    }

    // Preserve Devanagari, digits, or punctuation as-is
    out += ch;
    i += 1;
  }

  return out;
}

/**
 * Converts a single English phonetic word to Devanagari Hindi.
 * Leaves already-Devanagari words unchanged.
 */
export function transliterateWord(romanWord) {
  if (!romanWord) return "";
  // If no ASCII letters and no '.', return unchanged
  if (!/[a-zA-Z.]/.test(romanWord)) return romanWord;

  // Split leading/trailing punctuation so "sharma." -> "शर्मा।"
  const match = romanWord.match(/^([^a-zA-Z.]*)([a-zA-Z.]+)([^a-zA-Z.]*)$/);
  if (!match) {
    return applyRuleEngine(romanWord);
  }

  const [, lead, core, trail] = match;
  const lower = core.toLowerCase();
  if (COMMON_NAME_MAP[lower]) {
    return `${lead}${COMMON_NAME_MAP[lower]}${trail}`;
  }

  return `${lead}${applyRuleEngine(core)}${trail}`;
}

/**
 * Converts full sentences or multi-word names while preserving spaces.
 */
export function transliterateText(romanText) {
  if (!romanText) return "";
  return romanText
    .split(/(\s+)/)
    .map((token) => (/^\s+$/.test(token) ? token : transliterateWord(token)))
    .join("");
}

/**
 * Generates quick alternative vowel/phonetic variants for a Roman word
 * (e.g., "kumar" -> ["कुमार", "कुमर", "क़ुमार"]).
 */
export function getTransliterationVariants(romanWord) {
  if (!romanWord || !/[a-zA-Z]/.test(romanWord)) return [];
  const primary = transliterateWord(romanWord);
  const candidates = new Set([primary]);

  const noTrailAa = applyRuleEngine(romanWord, { trailingAAsAa: false });
  candidates.add(noTrailAa);

  const withTrailAa = applyRuleEngine(romanWord, { trailingAAsAa: true });
  candidates.add(withTrailAa);

  if (primary.includes("क")) {
    candidates.add(primary.replace("क", "क़"));
  }
  if (primary.endsWith("ि")) {
    candidates.add(primary.slice(0, -1) + "ी");
  } else if (primary.endsWith("ी")) {
    candidates.add(primary.slice(0, -1) + "ि");
  }
  if (primary.endsWith("ु")) {
    candidates.add(primary.slice(0, -1) + "ू");
  } else if (primary.endsWith("ू")) {
    candidates.add(primary.slice(0, -1) + "ु");
  }

  return Array.from(candidates).filter(Boolean).slice(0, 4);
}

export const QUICK_HINDI_CHARS = [
  "अ",
  "आ",
  "इ",
  "ई",
  "उ",
  "ऊ",
  "ए",
  "ऐ",
  "ओ",
  "औ",
  "ा",
  "ि",
  "ी",
  "ु",
  "ू",
  "े",
  "ै",
  "ो",
  "ौ",
  "ं",
  "ः",
  "ँ",
  "्",
  "क",
  "ख",
  "ग",
  "घ",
  "च",
  "ज",
  "ट",
  "ड",
  "त",
  "द",
  "न",
  "प",
  "ब",
  "म",
  "य",
  "र",
  "ल",
  "व",
  "श",
  "स",
  "ह",
  "।",
];
