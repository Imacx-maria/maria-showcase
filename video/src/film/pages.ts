import cut from "./cut.json";

// A project's page number is its place among the film's projects ("page" in cut.json); the
// running heads count up to the last one, and the page says the same number in words
// (scripts/site-system.mjs).
const parts: { id: string; page?: number }[] = cut;
export const PAGES = Math.max(...parts.map((part) => part.page ?? 0));
export const pageOf = (id: string) => parts.find((part) => part.id === id)?.page ?? 0;
