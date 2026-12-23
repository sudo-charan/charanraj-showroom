import * as T from "three";

// Dimensions are world metres. The painting occupies the back wall of the
// final bay; its canvas, frame, cornice and foundation are real scene meshes.
export const dragonWall = Object.freeze({ width: 12.9, height: 4.3, y: 3.62 });
export const dragonWallZ = (count, pitch) => -count * pitch - 3.5;

export function createDragonChamber(scene, count, pitch, stone, metal, relief) {
  const z = dragonWallZ(count, pitch);
  const group = new T.Group();
  group.position.z = z;
  scene.add(group);
  const box = new T.BoxGeometry();
  const lacquer = new T.MeshStandardMaterial({color:0x171c19,roughness:.72});
  const brass = new T.MeshStandardMaterial({color:0xa6a18b,metalness:.56,roughness:.52});
  const carved = new T.MeshStandardMaterial({
    color:0x515a52, map:relief, bumpMap:relief, bumpScale:.08, roughness:.91,
    emissive:0x79847d, emissiveMap:relief, emissiveIntensity:.12
  });
  function block(mat,x,y,depth,w,h,d) {
    const mesh = new T.Mesh(box,mat);
    mesh.position.set(x,y,depth);mesh.scale.set(w,h,d);group.add(mesh);
    return mesh;
  }
  // Close the vaulted corridor to the roof, including the space above the artwork.
  block(lacquer,0,5.6,-.35,15.5,11.2,.6);
  block(carved,0,7.36,-.005,14.55,3.85,.1);
  block(lacquer,0,.48,.14,14.8,.96,.44);
  block(carved,0,.49,.37,13.1,.72,.055);
  block(metal,0,.96,.39,14.8,.045,.06);
  block(lacquer,0,1.14,.15,14.6,.28,.3);
  block(lacquer,0,6.27,.15,14.75,.65,.34);
  block(brass,0,5.985,.34,14.65,.055,.055);

  // The pair of fluted pilasters echoes the side pillars already in the museum.
  for (const side of [-1,1]) {
    const x=side*6.94;
    block(lacquer,x,3.45,.24,.76,5.3,.56);
    block(lacquer,x,.85,.35,1.03,.45,.7);
    block(stone,x,6.13,.35,1.05,.45,.7);
    for(let n=-3;n<=3;n++) block(metal,x+n*.086,3.47,.548,.025,4.95,.03);
    block(brass,x,5.77,.56,.8,.045,.08);
    block(brass,x,1.18,.56,.8,.045,.08);
  }
  const arch = new T.Mesh(new T.TorusGeometry(1,.023,8,60,Math.PI),metal);
  arch.position.set(0,6.38,.32);arch.scale.set(7.05,4.28,4.2);group.add(arch);

  const {width,height,y}=dragonWall;
  block(lacquer,0,y,.24,width+.31,height+.31,.30);
  block(brass,0,y,.405,width+.24,height+.24,.045);
  block(lacquer,0,y,.433,width+.14,height+.14,.025);
  block(metal,0,y,.45,width+.045,height+.045,.018);
  const uniforms={
    revealUV:{value:new T.Vector2(.5,.51)},
    revealAmount:{value:0},
    revealAll:{value:0},
  };
  // Sample the very same texture in both ink and color. The inspection window
  // follows a ray-mapped texture coordinate: it is physically on the painting.
  const material=new T.MeshBasicMaterial({color:0x8d9990});
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.fragmentShader=`uniform vec2 revealUV;
      uniform float revealAmount;
      uniform float revealAll;
    `+shader.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
      #ifdef USE_MAP
        vec3 inkSource = diffuseColor.rgb;
        float luma = dot(inkSource,vec3(.2126,.7152,.0722));
        vec3 gray = vec3(.94,.97,.94) * pow(luma,1.10);
        // Two soft pools of reflected silver light near the top of the work.
        float lightA = exp(-8.0 * dot(vMapUv-vec2(.26,.72),vMapUv-vec2(.26,.72)));
        float lightB = exp(-8.0 * dot(vMapUv-vec2(.74,.72),vMapUv-vec2(.74,.72)));
        float lighting = .79 + .18 * max(lightA,lightB);
        vec2 delta = abs(vMapUv - revealUV) * vec2(3.,1.);
        float edge = max(delta.x,delta.y);
        float inkWindow = 1. - smoothstep(.122,.127,edge);
        float outline = smoothstep(.120,.124,edge)*(1.-smoothstep(.127,.131,edge));
        float reveal = max(revealAll, inkWindow * revealAmount);
        diffuseColor.rgb = mix(gray, inkSource, reveal) * lighting;
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.76,.64,.45),
          outline * revealAmount * (1.-revealAll) * .9);
      #endif
    `);
  };
  material.customProgramCacheKey=()=>"dragon-wall-mural-v1";
  const art=new T.Mesh(new T.PlaneGeometry(width,height),material);
  art.name="Dragon chamber — engraved mural";
  art.position.set(0,y,.467);group.add(art);
  const lamps=[];
  for(const side of [-1,1]){
    const fixture=new T.Mesh(new T.CylinderGeometry(.18,.24,.44,16),lacquer);
    fixture.position.set(side*4.3,6.65,2.1);
    fixture.rotation.x=-.55;group.add(fixture);
    const bulb=new T.Mesh(new T.SphereGeometry(.13,12,8),new T.MeshBasicMaterial({color:0xe5dfc7}));
    bulb.position.set(side*4.3,6.44,2.21);group.add(bulb);
    const spot=new T.SpotLight(0xe1d9c3,75,17,.54,.83);
    spot.position.set(side*4.3,6.43,2.2);
    spot.target.position.set(side*3.3,3.7,.42);
    group.add(spot,spot.target);lamps.push(spot);
  }
  return {group,art,material,uniforms,lamps,z};
}
