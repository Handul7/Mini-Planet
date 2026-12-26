import * as THREE from '../../vendor/three/build/three.module.min.js';

// One stock of patterned sheets, shared by the ground and the streets.
const sheets = new Map();
export function paperStock(name) {
  if (!sheets.has(name)) {
    const map = new THREE.TextureLoader().load(new URL(`../../assets/papercut/stationery/${name}.jpg`, import.meta.url).href);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 4;
    sheets.set(name, map);
  }
  return sheets.get(name);
}

// Project the paper grain onto the spherical scenery so the print stays fixed as guests orbit.
export function printLandscape(material, sea=false) {
  const previous=material.onBeforeCompile.bind(material);
  const previousKey=material.customProgramCacheKey();
  material.onBeforeCompile=(shader,renderer)=>{
    previous(shader,renderer);
    shader.uniforms.landscapeFiber={value:paperStock('fiber')};
    shader.vertexShader='varying vec3 vStockDir;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvStockDir=position;');
    shader.fragmentShader='varying vec3 vStockDir; uniform sampler2D landscapeFiber;\n'+shader.fragmentShader;
    const print=sea ? `
      vec2 tide=vec2(uvCard.x*31., uvCard.y*38.);
      float row=floor(tide.y);
      float u=fract(tide.x+.41*row+.14*sin(row*3.21))-.5;
      float v=fract(tide.y)-.39-.22*u*u*4.;
      float width=max(fwidth(v),.017);
      float line=(1.-smoothstep(.032,.032+width,abs(v)))*(1.-smoothstep(.28,.41,abs(u)));
      float sparse=step(.32,fract(sin(dot(vec2(floor(tide.x+.41*row+.14*sin(row*3.21)),row),vec2(12.98,78.23)))*4375.21));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.63,.81,.71),line*sparse*.53);
      diffuseColor.rgb*=.90+.12*smoothstep(-.15,.25,sin(tide.y*1.25+.62*sin(tide.x*.78)));
    ` : '';
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 nCard=normalize(vStockDir);
      vec2 uvCard=vec2(atan(nCard.x,nCard.z),asin(clamp(nCard.y,-1.,1.)));
      float tooth=texture2D(landscapeFiber,uvCard*3.8).g;
      diffuseColor.rgb*=.82+.27*tooth;
      ${print}`);
  };
  material.customProgramCacheKey=()=>previousKey+(sea?'-sea-paper':'-ground-paper');
  return material;
}
