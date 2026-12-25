export interface PathwayHashState {
  raw: string;
  id: string | null;
  valid: boolean;
}

export function parsePathwayHash(hash: string, knownIds: ReadonlySet<string>): PathwayHashState {
  let raw: string;
  try {
    raw = decodeURIComponent(hash.replace(/^#/, '')).trim();
  } catch {
    return { raw: hash, id: null, valid: false };
  }
  if (!raw) return { raw: '', id: null, valid: true };
  const id = raw.toLowerCase();
  return { raw, id: knownIds.has(id) ? id : null, valid: knownIds.has(id) };
}

export function hashForPathway(id: string): string {
  return `#${id}`;
}

