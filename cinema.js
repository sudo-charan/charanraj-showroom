import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { BokehPass } from "three/addons/postprocessing/BokehPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { Vector2 } from "three";
export function cinema(web, world, eye) {
  const c = new EffectComposer(web);
  c.setPixelRatio(Math.min(1, web.getPixelRatio()));
  const depth = new BokehPass(world, eye, { focus: 5.6, aperture: 0.0007, maxblur: 0.003 });
  c.addPass(new RenderPass(world, eye));
  c.addPass(depth);
  c.addPass(new UnrealBloomPass(new Vector2(innerWidth, innerHeight), 0.23, 0.42, 0.74));
  c.addPass(new OutputPass());
  c.disposeAll = () => {
    c.passes.forEach((p) => p.dispose?.());
    c.dispose();
  };
  return c;
}
