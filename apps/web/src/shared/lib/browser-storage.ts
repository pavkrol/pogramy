type Area = "local" | "session";

const storage = (area: Area): Storage => (area === "local" ? localStorage : sessionStorage);

// Private mode or blocked site data throws on access: the app keeps working, it just remembers nothing.
const attempt = <T>(action: () => T): T | undefined => {
  try {
    return action();
  } catch {
    return undefined;
  }
};

export const readStored = (area: Area, key: string): string | undefined =>
  attempt(() => storage(area).getItem(key)) ?? undefined;

export const readStoredJson = (area: Area, key: string): unknown => {
  const raw = readStored(area, key);
  return raw === undefined ? undefined : attempt((): unknown => JSON.parse(raw));
};

export const writeStored = (area: Area, key: string, value: string) => {
  attempt(() => storage(area).setItem(key, value));
};

export const writeStoredJson = (area: Area, key: string, value: unknown) =>
  writeStored(area, key, JSON.stringify(value));

export const removeStored = (area: Area, key: string) => {
  attempt(() => storage(area).removeItem(key));
};
