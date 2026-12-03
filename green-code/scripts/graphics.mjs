/** Travail de la puce graphique pendant qu'un navigateur affiche un décor. */
import { readdirSync, readFileSync } from "node:fs";

/** Sans ces options, Chromium sans fenêtre dessine avec le processeur. */
export const GPU_ARGS = ["--use-angle=gl", "--enable-gpu", "--ignore-gpu-blocklist"];

/** Les processus du navigateur : { type, id, cpuTime en secondes }. */
export async function processes(browser) {
  const cdp = await browser.newBrowserCDPSession();
  const { processInfo } = await cdp.send("SystemInfo.getProcessInfo");
  await cdp.detach();
  return processInfo;
}

export async function graphicsCard(browser) {
  const page = await browser.newPage();
  const name = await page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "";
  });
  await page.close();
  return name;
}

/**
 * Temps de calcul de la puce graphique (ms) utilisé par ces processus, compté par le noyau Linux
 * (drm-engine-* dans /proc/<pid>/fdinfo), sans droit particulier. null si le pilote ne le donne pas.
 */
export function graphicsTime(pids) {
  // plusieurs fichiers ouverts peuvent désigner le même client : on le compte une fois
  const clients = new Map();
  for (const pid of pids) {
    let files = [];
    try {
      files = readdirSync(`/proc/${pid}/fdinfo`);
    } catch {
      // processus terminé, ou autre système
    }
    for (const file of files) {
      let text = "";
      try {
        text = readFileSync(`/proc/${pid}/fdinfo/${file}`, "utf8");
      } catch {
        // fichier refermé entre-temps
      }
      const engines = [...text.matchAll(/^drm-engine-(?!capacity)\S+:\s+(\d+) ns$/gm)];
      if (!engines.length) continue;
      const client = text.match(/^drm-client-id:\s+(\d+)$/m)?.[1];
      const card = text.match(/^drm-pdev:\s+(\S+)$/m)?.[1];
      clients.set(
        `${card} ${client}`,
        engines.reduce((sum, [, ns]) => sum + Number(ns) / 1e6, 0),
      );
    }
  }
  return clients.size ? [...clients.values()].reduce((a, b) => a + b, 0) : null;
}

/** Exécuté dans la page avant ses scripts : compte les images, ordres de dessin et triangles WebGL. */
export function countDraws() {
  const draws = { frames: 0, calls: 0, triangles: 0, pixels: 0 };
  window.__draws = draws;
  let last;
  const gl = window.WebGL2RenderingContext.prototype;
  const count = (name, vertices, copies) => {
    const original = gl[name];
    gl[name] = function (...args) {
      // cette horloge n'avance qu'entre deux images
      const now = document.timeline.currentTime;
      if (now !== last) {
        last = now;
        draws.frames++;
        draws.pixels = this.drawingBufferWidth * this.drawingBufferHeight;
      }
      draws.calls++;
      if (args[0] === this.TRIANGLES)
        draws.triangles += (args[vertices] / 3) * (copies ? args[copies] : 1);
      return original.apply(this, args);
    };
  };
  count("drawElements", 1);
  count("drawArrays", 2);
  count("drawElementsInstanced", 1, 4);
  count("drawArraysInstanced", 2, 3);
}
