/** Capitalises the first letter of every word for display. Other letters stay as they are, so "HbA1c" and "ECG" survive. */
export function categoryLabel(name: string): string {
  return name.trim().replace(/(^|[\s\-/(&,+])([a-z])/g, (_, before: string, letter: string) => before + letter.toUpperCase());
}
