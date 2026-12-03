import {
  Camera,
  FloatType,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshNormalMaterial,
  type PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  WebGLRenderTarget,
  type WebGLRenderer,
} from "three";

/** Dessine la carte avec un trait autour des formes, puis lisse l'image. */
export function createOutline(renderer: WebGLRenderer, scene: Scene) {
  const colors = new WebGLRenderTarget(1, 1);
  const normals = new WebGLRenderTarget(1, 1, { type: FloatType });
  const drawing = new WebGLRenderTarget(1, 1);
  const flat = new MeshBasicMaterial();
  const normal = new MeshNormalMaterial();
  const quad = new Mesh(new PlaneGeometry(2, 2));
  const quadScene = new Scene().add(quad);
  const quadCamera = new Camera();
  const ink = new ShaderMaterial({ uniforms: { colors: { value: colors.texture } } });
  const smooth = new ShaderMaterial({ uniforms: { drawing: { value: drawing.texture } } });

  const pass = (target: WebGLRenderTarget, material: Material, camera: PerspectiveCamera) => {
    scene.overrideMaterial = material;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
  };
  const fullScreen = (target: WebGLRenderTarget | null, material: Material) => {
    quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(quadScene, quadCamera);
  };

  return {
    resize(width: number, height: number) {
      for (const target of [colors, normals, drawing]) target.setSize(width, height);
    },
    render(camera: PerspectiveCamera) {
      pass(colors, flat, camera);
      pass(normals, normal, camera);
      fullScreen(drawing, ink);
      fullScreen(null, smooth);
    },
    dispose() {
      for (const target of [colors, normals, drawing]) target.dispose();
    },
  };
}
