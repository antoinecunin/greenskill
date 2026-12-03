import { Mesh, MeshLambertMaterial, PlaneGeometry, type Scene, SphereGeometry } from "three";

/** Le sol, la lune et un lac. */
export function addTerrain(scene: Scene): void {
  const ground = new PlaneGeometry(800, 800, 320, 320);
  ground.rotateX(-Math.PI / 2);
  scene.add(new Mesh(ground, new MeshLambertMaterial({ color: 0xd8a060 })));

  const moon = new Mesh(new SphereGeometry(6, 24, 16), new MeshLambertMaterial());
  moon.position.set(0, 120, -400);
  scene.add(moon);

  // une seule bande, découpée dans sa longueur
  const river = new PlaneGeometry(300, 4, 200, 1);
  river.rotateX(-Math.PI / 2);
  scene.add(new Mesh(river, new MeshLambertMaterial({ color: 0x4090c0 })));
}
