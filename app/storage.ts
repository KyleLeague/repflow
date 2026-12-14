import { journal, type Journal } from "./model.ts";
const key = "repflow:journal:v1";
type Store = Pick<Storage, "getItem" | "setItem">;
export function read(store: Store) {
  const text = store.getItem(key);
  if (text === null) return { revision: 0, data: null };
  const { revision, data } = JSON.parse(text);
  if (!Number.isSafeInteger(revision) || revision < 1)
    throw new Error("Invalid revision");
  return { revision, data: journal.parse(data) };
}
export function write(store: Store, revision: number, data: Journal) {
  const row = read(store);
  if (row.revision !== revision) return false;
  const value = JSON.stringify({
    revision: revision + 1,
    data: journal.parse(data),
  });
  store.setItem(key, value);
  return true;
}
