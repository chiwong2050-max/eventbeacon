// Profanity filter: hides rude words on public pages and flags them for admin.
const RUDE_WORDS = [
  'fuck',
  'fucking',
  'shit',
  'cunt',
  'bitch',
  'bastard',
  'dick',
  'wanker',
  'arsehole',
  'asshole',
  'bollocks',
  'piss',
  'slut',
  'whore',
  'nigger',
  'faggot',
];

export function containsRudeWords(text: string): boolean {
  const t = text.toLowerCase();
  return RUDE_WORDS.some((w) => t.includes(w));
}

// Replace rude words with asterisks for public display.
export function maskRudeWords(text: string): string {
  let out = text;
  for (const w of RUDE_WORDS) {
    const re = new RegExp(w, 'gi');
    out = out.replace(re, '*'.repeat(w.length));
  }
  return out;
}

// Returns the list of rude words found (for admin flagging).
export function findRudeWords(text: string): string[] {
  const t = text.toLowerCase();
  return RUDE_WORDS.filter((w) => t.includes(w));
}
