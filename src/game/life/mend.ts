import * as z from 'zod';

/** A slice of the save in which a damaged field starts afresh alone, and the rest of the slice is kept. */
export function mended<S extends z.ZodObject>(schema: S, initial: () => z.output<S>) {
  return schema.catch(({ value }) => salvage(schema, value, initial()));
}

/** What can still be read of a damaged slice, over a fresh one. */
function salvage<S extends z.ZodObject>(schema: S, damaged: unknown, fresh: z.output<S>): z.output<S> {
  if (typeof damaged !== 'object' || damaged === null) return fresh;
  const readable = Object.entries(damaged).filter(([key, value]) => key in schema.shape && z.safeParse(schema.shape[key], value).success);
  const result = schema.safeParse({ ...fresh, ...Object.fromEntries(readable) });
  return result.success ? result.data : fresh;
}
