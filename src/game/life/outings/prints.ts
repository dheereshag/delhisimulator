import { get, set } from 'idb-keyval';

/** Where the browser keeps the picture itself. The save only remembers how good it was. */
const drawer = (film: string, subject: string): string => `delhi-photo:${film}:${subject}`;

/** idb-keyval can also throw synchronously when storage is blocked, so both wait inside try. */
export async function savePrint(film: string, subject: string, picture: string): Promise<void> {
  try {
    await set(drawer(film, subject), picture);
  } catch {
    // The album still knows about it, and shows an empty corner.
  }
}

export async function loadPrint(film: string, subject: string): Promise<string | null> {
  try {
    return await get<string>(drawer(film, subject)) ?? null;
  } catch {
    return null;
  }
}
