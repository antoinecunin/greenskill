import { useEffect, useState } from "react";
import { getJson } from "./api";

interface Loaded<T> {
  data: T | null;
  error: string | null;
}

/** Charge une ressource de l'API ; `null` met en pause, changer `revision` force une relecture. */
export function useApi<T>(path: string | null, revision = 0): Loaded<T> {
  const [state, setState] = useState<Loaded<T>>({ data: null, error: null });

  useEffect(() => {
    if (path === null) return;
    const controller = new AbortController();
    getJson<T>(path, controller.signal)
      .then((data) => setState({ data, error: null }))
      .catch((error: Error) => {
        if (!controller.signal.aborted) setState({ data: null, error: error.message });
      });
    return () => controller.abort();
  }, [path, revision]);

  return state;
}

/** Heure courante, rafraîchie à l'intervalle demandé. */
export function useNow(intervalMs: number): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}

/** Valeur stabilisée : ne change qu'après une pause dans la saisie. */
export function useSettled<T>(value: T, delayMs: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return settled;
}

/** Raccourci clavier global, ignoré pendant la saisie dans un champ. */
export function useShortcut(key: string, action: () => void) {
  useEffect(() => {
    document.addEventListener("keydown", (event) => {
      if (event.key !== key || event.target instanceof HTMLInputElement) return;
      event.preventDefault();
      action();
    });
  }, [key, action]);
}
