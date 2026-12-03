import { useEffect, useRef } from "react";
import { BoxGeometry, Mesh, MeshLambertMaterial, PerspectiveCamera, Scene, WebGLRenderer } from "three";

/** Le sac à dos, qui tourne sur lui-même. */
export function Preview() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!canvas.current) return;
    const renderer = new WebGLRenderer({ canvas: canvas.current });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    const scene = new Scene();
    const camera = new PerspectiveCamera(40, 1, 0.1, 50);
    camera.position.z = 4;
    const bag = new Mesh(new BoxGeometry(1, 1.4, 0.6), new MeshLambertMaterial());
    scene.add(bag);
    const loop = () => {
      requestAnimationFrame(loop);
      bag.rotation.y += 0.01;
      renderer.render(scene, camera);
    };
    loop();
  }, []);
  return <canvas ref={canvas} width={300} height={300} />;
}
