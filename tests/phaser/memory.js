const memory = new Map();
export const set = async (key, value) => memory.set(key, structuredClone(value));
export const get = async key => structuredClone(memory.get(key));
export const del = async key => memory.delete(key);
export const isolated = true;
