import { DirectionalLight, PerspectiveCamera, Scene, Timer, Vector3, WebGLRenderer } from "three";
import { addFlag } from "./flag";
import { createLabel } from "./label";
import { createOutline } from "./outline";
import { addPeople, followPath } from "./people";
import { addTerrain } from "./terrain";

const FRAME_SECONDS = 1 / 30;

export function createMap(canvas: HTMLCanvasElement) {
  const scene = new Scene();
  addTerrain(scene);
  const people = addPeople(scene);
  const flag = addFlag(scene);
  const label = createLabel(canvas.parentElement ?? document.body);
  const sun = new DirectionalLight(0xffffff, 3);
  sun.castShadow = true;
  scene.add(sun);

  const renderer = new WebGLRenderer({ canvas });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const outline = createOutline(renderer, scene);
  const camera = new PerspectiveCamera(40, 1, 0.1, 900);
  const eye = new Vector3();

  const observer = new ResizeObserver(() => {
    const { clientWidth, clientHeight } = canvas;
    renderer.setSize(clientWidth, clientHeight, false);
    outline.resize(clientWidth, clientHeight);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
  });
  observer.observe(canvas);

  const timer = new Timer();
  let pending = 0;
  let frame = 0;
  renderer.setAnimationLoop(() => {
    timer.update();
    pending += timer.getDelta();
    if (pending < FRAME_SECONDS) return;
    const seconds = pending;
    pending = 0;
    for (const person of people) followPath(person, seconds);
    flag.tick(seconds);
    camera.position.lerp(eye.set(12, 9, 16), 0.04);
    camera.lookAt(scene.position);
    label.tick(seconds, camera);
    renderer.shadowMap.needsUpdate = frame++ % 8 === 0;
    outline.render(camera);
  });

  return {
    dispose() {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      outline.dispose();
      renderer.dispose();
    },
  };
}
