/** Adds a trimmed tag unless it is blank or already there (case-insensitive). */
export function addTag(tags: string[], value: string): string[] {
  const tag = value.trim()
  if (!tag || tags.some((t) => t.toLowerCase() === tag.toLowerCase())) return tags
  return [...tags, tag]
}

export function removeTag(tags: string[], value: string): string[] {
  return tags.filter((t) => t !== value)
}
