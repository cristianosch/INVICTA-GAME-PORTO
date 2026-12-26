import * as T from "three";

// Project each vertical face in metres, so the tile size does not depend on
// the dimensions or orientation of a building.
export function wallUV(g: T.BufferGeometry, base: number) {
  const p = g.getAttribute("position"),
    uv = g.getAttribute("uv"),
    normal = g.getAttribute("normal");
  for (let i = 0; i < p.count; i++) {
    uv.setXY(
      i,
      p.getX(i) * normal.getZ(i) - p.getZ(i) * normal.getX(i),
      p.getY(i) - base,
    );
  }
}
export function finish(material: T.MeshStandardMaterial, tiled: boolean) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec2 wall;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nwall=uv;",
      );
    shader.fragmentShader =
      "varying vec2 wall;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
 #include <color_fragment>
 float detail=1.-smoothstep(.025,.16,length(fwidth(wall)));
 vec2 stone=wall*vec2(1.6,3.);
 stone.x+=mod(floor(stone.y),2.)*.5;
 vec2 joint=abs(fract(stone)-.5);
 float grout=smoothstep(.45,.5,max(joint.x,joint.y));
 vec3 baseStone=vec3(.30,.27,.25)*(.9+.12*fract(dot(floor(stone),vec2(.73,.38)))-.3*grout*detail);
 ${
   tiled
     ? `
 vec2 tile=fract(wall*4.)-.5;
 float motif=abs(length(abs(tile)-vec2(.22))-.19);
 vec3 glaze=mix(vec3(.78,.82,.79),vec3(.035,.18,.36),1.-smoothstep(.03,.065,motif));
 diffuseColor.rgb=mix(diffuseColor.rgb,glaze,detail);
 `
     : ""
 }
 if(wall.y<3.25)diffuseColor.rgb=mix(baseStone,vec3(.69,.58,.43),.34);
 float cornice=abs(mod(wall.y+.13,3.4)-.13);
 diffuseColor.rgb*=1.-.23*detail*(1.-smoothstep(.06,.21,cornice));
 if(cornice<.052)diffuseColor.rgb=vec3(.83,.73,.58);
 if(abs(wall.y-.87)<.045)diffuseColor.rgb=vec3(.69,.64,.56);
 `,
      );
  };
  material.customProgramCacheKey = () => (tiled ? "azulejo" : "stucco");
}
