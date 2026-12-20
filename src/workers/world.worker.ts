import { expose } from "comlink";
import { openDB } from "idb";
export async function read(url: string) {
  const db = await openDB("porto", 1, {
    upgrade(db) {
      db.createObjectStore("chunks");
    },
  }).catch(() => null);
  const data = await db?.get("chunks", url);
  if (data) return data;
  const res = await fetch(url);
  if (!res.ok) throw Error(url);
  const value = await res.json();
  await db?.put("chunks", value, url).catch(() => {});
  return value;
}
expose(read);
