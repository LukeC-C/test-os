/** `@id` tokens that name a known agent (case-insensitive), deduped, in first-seen order. */
export function parseMentions(text: string, agentIds: string[]): string[] {
  const known = new Map(agentIds.map((id) => [id.toLowerCase(), id]));
  const out: string[] = [];
  for (const m of text.matchAll(/(?:^|[^\w@])@([\w-]+)\b(?![.@]\w)/g)) {
    const id = known.get(m[1].toLowerCase());
    if (id && !out.includes(id)) out.push(id);
  }
  return out;
}
