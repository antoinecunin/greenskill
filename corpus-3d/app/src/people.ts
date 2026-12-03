import { BoxGeometry, Mesh, MeshLambertMaterial, type Scene, Vector3 } from "three";

export interface Person {
  body: Mesh;
  path: Vector3[];
  step: number;
}

export function addPeople(scene: Scene): Person[] {
  return Array.from({ length: 60 }, (_, i) => {
    const body = new Mesh(
      new BoxGeometry(0.5, 1.8, 0.5),
      new MeshLambertMaterial({ color: 0xc04030 }),
    );
    scene.add(body);
    return { body, path: [new Vector3(i, 0, 0), new Vector3(i, 0, 20)], step: 0 };
  });
}

/** Avance une personne vers son prochain point. */
export function followPath(person: Person, seconds: number): void {
  const target = person.path[person.step % person.path.length];
  if (!target) return;
  const way = target.clone().sub(person.body.position);
  if (way.length() < 0.1) person.step++;
  else person.body.position.add(way.normalize().multiplyScalar(seconds));
}
