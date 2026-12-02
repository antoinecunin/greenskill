const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function parse<T>(res: Response): Promise<T> {
  const body = (await res.json()) as T & { error?: string };
  if (!res.ok) throw new Error(body.error ?? `Erreur ${res.status}`);
  return body;
}

/** Lecture de l'API. Le wifi du hangar est capricieux : trois essais avant d'abandonner. */
export async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(`/api${path}`, signal ? { signal } : {});
      return await parse<T>(res);
    } catch (error) {
      // fetch lève une TypeError quand la connexion est coupée ; le reste n'a pas à être retenté
      if (!(error instanceof TypeError) || attempt === 3) throw error;
      await pause(300 * attempt);
    }
  }
}

export async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return parse<T>(res);
}
