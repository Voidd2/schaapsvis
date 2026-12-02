export function metaSnippet(value: string, max = 160) {
  const text = value.replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  const sentenceEnd = text.lastIndexOf(". ", max - 1);
  if (sentenceEnd >= Math.floor(max * 0.65)) return text.slice(0, sentenceEnd + 1);
  const wordEnd = text.lastIndexOf(" ", max - 2);
  return `${text.slice(0, Math.max(1, wordEnd)).replace(/[,:;—–-]+$/, "")}…`;
}
