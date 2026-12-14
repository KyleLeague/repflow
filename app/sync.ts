import { useEffect, useRef, useState } from "react";
import { initial, type Journal } from "./model";
import { read, write } from "./storage";
export function useJournal() {
  const [data, setData] = useState(initial);
  const [status, state] = useState<
    "loading" | "error" | "failed" | "conflict" | "full" | "saved" | "saving"
  >("loading");
  const revision = useRef(-1);
  const dirty = useRef(false);
  function load(_reset = false) {
    try {
      const snapshot = read(localStorage);
      revision.current = snapshot.revision;
      setData(snapshot.data ?? initial);
      dirty.current = false;
      state("saved");
    } catch {
      state("error");
    }
  }
  function save(next: Journal) {
    if (revision.current < 0 || status === "conflict") return;
    setData(next);
    dirty.current = true;
    try {
      if (!write(localStorage, revision.current, next)) {
        state("conflict");
        return;
      }
      revision.current += 1;
      dirty.current = false;
      state("saved");
    } catch (e) {
      state(
        e instanceof DOMException && e.name === "QuotaExceededError"
          ? "full"
          : "failed",
      );
    }
  }
  useEffect(() => {
    load();
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);
  return { data, status, load, save, send: () => save(data) };
}
