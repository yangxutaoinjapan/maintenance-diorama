// What the model stands on: the polished floor of a dark studio, which runs up into the wall behind without an edge.
// Nothing is drawn on it and nothing moves in it. It carries the block's own reflection, its soft shadow and one
// pool of light, and says how things are before a word is read:
//   fair 1   the big lamp is on, the wall behind glows a little, warm grey
//   fair 0   the lamp is turned down: a cool dark room, and light only close to the model
import * as THREE from "three";
import { STUDIO } from "./look.js";

const VERT = /* glsl */ `
uniform mat4 uInv;uniform vec3 uEye;varying vec3 vRay;
void main(){vec4 p=uInv*vec4(position.xy,1.,1.);vRay=p.xyz/p.w-uEye;gl_Position=vec4(position.xy,1.,1.);}`;
const FRAG = (small) => /* glsl */ `
uniform vec3 uEye,uMid;uniform float uFair,uY,uMirrorOn;uniform vec4 uBox;uniform sampler2D uMirror;uniform mat4 uMirrorM;
varying vec3 vRay;
${STUDIO}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float off(vec2 p,vec2 by){vec2 c=(uBox.xy+uBox.zw)*.5+by,h=(uBox.zw-uBox.xy)*.5,q=abs(p-c)-h;return length(max(q,0.))+min(max(q.x,q.y),0.);}
void main(){
  vec3 d=normalize(vRay);
  // the wall: brightest behind the model, falling off to all sides
  vec3 to=normalize(uMid-uEye);float a=acos(clamp(dot(d,to),-1.,1.));
  vec3 wall=mix(mix(vec3(.0040,.0048,.0062),vec3(.0072,.0082,.0100),uFair),mix(vec3(.0150,.0185,.0240),vec3(.0960,.0890,.0800),uFair),exp(-a*a*6.4));
  vec3 col=wall;
  if(d.y<-.004){
    float m=(uY-uEye.y)/d.y;vec2 p=uEye.xz+d.xz*m,c=(uBox.xy+uBox.zw)*.5;vec3 P=vec3(p.x,uY,p.y);
    // one wide pool of light, a little to the front left, where the lamp hangs
    vec2 r=(p-c-vec2(-10.,16.))/vec2(78.,62.);float pool=exp(-dot(r,r)*1.15);
    vec3 fl=mix(vec3(.0060,.0070,.0086),vec3(.0125,.0122,.0120),uFair)+pool*mix(vec3(.0150,.0182,.0230),vec3(.0880,.0815,.0735),uFair);
    // the shadow: tight where the block meets the floor, long and soft away from the lamp
    float d0=off(p,vec2(0.)),sh=0.;
    for(int i=0;i<6;i++){float t=(float(i)+.5)/6.;sh=max(sh,(1.-smoothstep(-2.-9.*t,3.+22.*t,off(p,vec2(33.,-8.)*t)))*(1.-.55*t));}
    fl*=(1.-.70*sh)*(1.-.80*exp(-max(d0,0.)*.42))*(1.-.35*exp(-max(d0,0.)*.075));
    // what the polish shows
    float fr=.035+.55*pow(clamp(1.+d.y,0.,1.),5.);
    vec3 seen=vec3(0.);
    if(uMirrorOn>0.){
      vec4 q=uMirrorM*vec4(P,1.);vec2 uv=q.xy/q.w;
      if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.&&q.w>0.){
        float b=.0012+.0009*max(d0,0.),w=0.,j=h21(gl_FragCoord.xy)*6.28; // the further from the block, the softer
        for(int i=0;i<${small ? 5 : 9};i++){float f=(float(i)+.5)/${small ? "5." : "9."},t=j+float(i)*2.4;vec2 o=vec2(cos(t)*.7,sin(t)*1.5)*sqrt(f)*b;seen+=texture2D(uMirror,uv+o).rgb;w+=1.;}
        seen/=w;vec2 e=smoothstep(vec2(0.),vec2(.05),uv)*smoothstep(vec2(1.),vec2(.95),uv);seen*=e.x*e.y;
      }
    }
    fl+=min(seen,vec3(2.))*(.16+fr)*exp(-max(d0,0.)*.035);
    col=mix(wall,fl,exp(-pow(max(m-60.,0.)/190.,1.5))*smoothstep(-.004,-.12,d.y));
  }
  col+=(h21(gl_FragCoord.xy)-.5)*.0011; // no bands in a slow gradient
  gl_FragColor=vec4(max(col,0.),1.);
}`;

// box: [x0, z0, x1, z1] of the block's foot, y: the floor
export function makeBackdrop({ small, box, y, mid, mirror }) {
  const uniforms = { uInv: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() }, uMid: { value: new THREE.Vector3(...mid) }, uFair: { value: 0 }, uY: { value: y }, uBox: { value: new THREE.Vector4(...box) }, uMirror: { value: mirror.texture }, uMirrorM: { value: mirror.matrix }, uMirrorOn: { value: 1 } };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG(small), depthWrite: false, toneMapped: false, fog: false }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 1000; // after everything solid, so that only what is left free is worked out
  mesh.onBeforeRender = (_r, _s, camera) => {
    uniforms.uInv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    uniforms.uEye.value.setFromMatrixPosition(camera.matrixWorld);
  };
  return { mesh, set(fair) { uniforms.uFair.value = fair; } };
}
