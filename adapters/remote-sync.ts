"use client";
import { useState, useRef, useEffect } from "react";
import { initial, type Journal } from "../app/model";
export function useJournal() {
  const [data, set] = useState<Journal>(initial),
    [status, state] = useState("loading");
  const sync = useRef({
    rev: 0,
    key: "",
    pending: null as Journal | null,
    writing: false,
    conflict: false,
  });
  async function send() {
    const s = sync.current;
    if (s.writing || s.conflict || !s.pending) return;
    s.writing = true;
    state("saving");
    try {
      while (s.pending) {
        const data: Journal = s.pending;
        const r = await fetch("/api/journal", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ revision: s.rev, data }),
        });
        if (r.status === 409) {
          s.conflict = true;
          state("conflict");
          return;
        }
        if (r.status === 413) {
          state("full");
          return;
        }
        if (!r.ok) throw Error();
        s.rev = ((await r.json()) as { revision: number }).revision;
        if (s.pending === data) s.pending = null;
        cache();
      }
      state("saved");
    } catch {
      state("failed");
    } finally {
      s.writing = false;
    }
  }
  function cache() {
    const s = sync.current;
    try {
      if (s.pending)
        localStorage.setItem(
          s.key,
          JSON.stringify({ rev: s.rev, data: s.pending }),
        );
      else localStorage.removeItem(s.key);
    } catch {}
  }
  async function load(reset = false) {
    const s = sync.current;
    state("loading");
    try {
      const response = await fetch("/api/journal", { cache: "no-store" });
      if (!response.ok) throw Error();
      const {
        cache: key,
        revision,
        data,
      } = (await response.json()) as {
        cache: string;
        revision: number;
        data: Journal | null;
      };
      s.rev = revision;
      s.key = "repflow-v1:" + key;
      s.conflict = false;
      let pending;
      try {
        pending = JSON.parse(localStorage.getItem(s.key) || "null");
      } catch {}
      if (
        reset ||
        !pending ||
        JSON.stringify(pending.data) === JSON.stringify(data)
      ) {
        set(data || initial);
        s.pending = null;
        cache();
        state("saved");
      } else {
        s.pending = pending.data;
        set(pending.data);
        if (revision !== pending.rev) {
          s.conflict = true;
          state("conflict");
        } else void send();
      }
    } catch {
      state("error");
    }
  }
  useEffect(() => {
    void load();
    function syncOnline() {
      void send();
    }
    function warn(e: BeforeUnloadEvent) {
      if (sync.current.pending) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("online", syncOnline);
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("online", syncOnline);
      window.removeEventListener("beforeunload", warn);
    };
  }, []);
  function save(next: Journal) {
    const s = sync.current;
    if (!s.key || s.conflict) return;
    set(next);
    s.pending = next;
    cache();
    void send();
  }
  return { data, status, save, send, load };
}
