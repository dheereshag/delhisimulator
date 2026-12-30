let name = 'Aman';

/** The name he was given on the form, or by his parents. */
export function callHim(chosen: string): void {
  name = chosen;
}

/** Every line is written for Aman. This is where he gets his own name. */
export const named = (text: string): string => name === 'Aman' ? text : text.replace(/(?<!\p{L})Aman(?!\p{L})/gu, () => name);
