import { Mesh, MeshLambertMaterial, PlaneGeometry, type Scene } from "three";

/** Un drapeau qui flotte au vent. */
export function addFlag(scene: Scene) {
  const flag = new Mesh(new PlaneGeometry(2, 1, 12, 4), new MeshLambertMaterial());
  scene.add(flag);
  let wind = 0;
  return {
    tick(seconds: number) {
      wind += seconds;
      const cloth = new PlaneGeometry(2, 1, 12, 4);
      const points = cloth.getAttribute("position");
      for (let i = 0; i < points.count; i++) points.setZ(i, Math.sin(points.getX(i) * 3 + wind) / 8);
      flag.geometry = cloth;
    },
  };
}
