// Detects a mismatch between the class range written in admission text
// (e.g. "Playgroup to Class IX") and the list of available classes (e.g. up to Class-12).
const roman: Record<string, number> = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12 };

export function classNumber(label: string): number | null {
  const match = /class[\s-]*([0-9]{1,2}|[ivx]{1,4})\b/i.exec(label) ?? /^\s*([0-9]{1,2}|[ivx]{1,4})\s*(st|nd|rd|th)?\s*$/i.exec(label);
  if (!match) return null;
  const token = match[1].toUpperCase();
  const value = /^\d+$/.test(token) ? Number(token) : roman[token];
  return value && value >= 1 && value <= 12 ? value : null;
}

export function highestListedClass(classes: string[]) {
  const numbers = classes.map(classNumber).filter((n): n is number => n !== null);
  return numbers.length ? Math.max(...numbers) : null;
}

// Highest class mentioned as the end of a range in free text ("... to Class IX", "up to Class 10").
export function highestMentionedClass(text: string | null | undefined) {
  if (!text) return null;
  const matches = [...text.matchAll(/(?:to|till|upto|up to|-|–)\s*class[\s-]*([0-9]{1,2}|[ivx]{1,4})\b/gi)];
  const numbers = matches.map((m) => classNumber(`Class ${m[1]}`)).filter((n): n is number => n !== null);
  return numbers.length ? Math.max(...numbers) : null;
}

export function classRangeWarning(headline: string | null | undefined, introduction: string | null | undefined, classes: string[]) {
  const listed = highestListedClass(classes);
  const mentioned = highestMentionedClass(`${headline ?? ""} ${introduction ?? ""}`);
  if (listed === null || mentioned === null || listed === mentioned) return null;
  return `The admission text says classes up to Class ${mentioned}, but the "Available classes" list goes up to Class ${listed}. Please make them match.`;
}
