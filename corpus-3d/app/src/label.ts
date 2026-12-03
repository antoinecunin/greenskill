import { type PerspectiveCamera, Vector3 } from "three";

/** Une étiquette HTML qui suit un point de la carte. */
export function createLabel(parent: HTMLElement) {
  const label = document.createElement("span");
  label.className = "label";
  label.textContent = "Refuge";
  parent.append(label);
  const at = new Vector3();
  let width = 0;
  new ResizeObserver(() => {
    width = parent.clientWidth;
  }).observe(parent);
  return {
    tick(_seconds: number, camera: PerspectiveCamera) {
      at.set(4, 3, 0).project(camera);
      label.style.top = `${20 - at.y * 10}%`;
      label.style.left = `${((at.x + 1) / 2) * width - label.offsetWidth / 2}px`;
    },
  };
}
