// What lies round the model: a city far below it at night, seen through drifting
// clouds, and above the horizon the sky. One picture behind everything, worked out
// for each pixel from where the camera looks, so that it moves as a far-away place
// does when the model turns. It says how things are before a word is read:
//   fair 1   a clear evening, the last light on the horizon, thin clouds, the city lit
//   fair 0   rain: a low dark ceiling, and only a dull glow comes through
// Soft on purpose: the model is what the eye should rest on.
import * as THREE from "three";

export const VERT = /* glsl */ `
uniform mat4 uInv;
varying vec3 vRay;
void main(){vec4 p=uInv*vec4(position.xy,1.,1.);vRay=p.xyz/p.w-uEye;gl_Position=vec4(position.xy,1.,1.);}`;

// steps: how finely the clouds are drawn
export const fragment = (steps) => /* glsl */ `
uniform float uT,uFair;uniform vec3 uTint;
varying vec3 vRay;
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
const mat2 R=mat2(.8,.6,-.6,.8);
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<${steps};i++){s+=a*vn(p);p=R*p*2.03+17.;a*=.5;}return s/(1.-pow(.5,${steps}.));}
// street lamps in rows, as a town looks from the air: every so far a road, on it one lamp after the other
vec3 rows(vec2 p,float every,float gap,float seed,float px){
  float n=floor(p.x/every),x=(fract(p.x/every)-.5)*every,c=floor(p.y/gap+h21(vec2(n,seed))),y=(fract(p.y/gap+h21(vec2(n,seed)))-.5)*gap;
  float k=h21(vec2(n,c)+seed),r=.34+.30*k,e=max(.35,px*1.2),here=step(.30,vn(vec2(n*3.7+seed,p.y*.021)));
  return mix(vec3(1.,.50,.20),vec3(1.,.80,.54),h21(vec2(c,n)+seed))*smoothstep(r+e,r-e*.5,length(vec2(x,y)))*(.3+.7*k)*here*min(1.,1.3/(1.+px));
}
// round heads and sharp creases between them
float puff(vec2 p){float s=0.,a=.5;for(int i=0;i<${steps};i++){s+=a*abs(vn(p)*2.-1.);p=R*p*2.17+9.;a*=.48;}return s;}
// how high the clouds stand at a place: wide banks, heaped up in heads, drifting slowly
float heap(vec2 q){vec2 w=vec2(uT*.55,uT*.20);return fbm((q+w)*.0078)*.72+puff((q+w*1.3)*.0135)*.62;}
void main(){
  vec3 d=normalize(vRay);float up=d.y,fair=uFair;
  float side=.5+.5*dot(normalize(d.xz+1e-5),normalize(vec2(-.86,-.50)));side*=side; // where the sun went down
  // what everything far away fades into
  vec3 low=mix(vec3(.0105,.0145,.029),mix(vec3(.036,.070,.150),vec3(.250,.140,.115),side*.8),fair);
  vec3 col;
  if(up<-.012){
    float m=(-GROUND-uEye.y)/up;vec2 p=uEye.xz+d.xz*m,q=uEye.xz+d.xz*m*.74;float px=m*.0011/max(.12,-up);
    float far=1.-exp(-pow(m/mix(560.,820.,fair),1.6));
    // ---- the city, seen only where the clouds let it through
    float quarter=smoothstep(.34,.80,vn(p*.0105+3.));
    vec3 land=mix(vec3(.0025,.004,.010),vec3(.0045,.0095,.026),fair)+vec3(.36,.165,.065)*quarter*.030;
    vec2 g=mat2(.94,.34,-.34,.94)*p;
    land+=(rows(g,17.,4.6,1.,px)+rows(g.yx,23.,4.6,7.,px)*.8)*(.05+.95*quarter)*.34+(rows(g,102.,3.4,31.,px)+rows(g.yx+40.,138.,3.4,37.,px))*.42;
    // ---- the clouds, lit from the side the last light comes from
    float a=heap(q),l=heap(q+vec2(-7.,-5.)),thick=smoothstep(mix(.36,.50,fair),mix(.54,.67,fair),a),rim=clamp((a-l)*4.2+.34,0.,1.);
    float fold=smoothstep(.44,.86,a);
    vec3 dark=mix(vec3(.0060,.0086,.018),vec3(.0125,.0290,.072),fair);
    vec3 bright=mix(vec3(.0330,.0460,.078),mix(vec3(.062,.140,.265),vec3(.330,.215,.200),side*.85),fair);
    vec3 cloud=mix(dark,bright,rim*(.30+.70*fold));
    cloud+=vec3(.36,.165,.065)*quarter*mix(.026,.016,fair)*(1.-fold); // from below, by the streets
    col=mix(land,cloud,thick*mix(.985,.95,fair));
    // the light of the model itself falls on the clouds under it
    float near=length((q-vec2(0.,-2.))*vec2(.8,1.));col+=mix(vec3(.030,.026,.030),vec3(.034,.040,.056),fair)*exp(-near*near/5200.)*(.35+.65*fold);
    col=mix(col,low,far);
  }else{
    vec3 top=mix(vec3(.0025,.004,.010),vec3(.0065,.016,.048),fair);
    col=mix(low,top,1.-exp(-up*mix(3.0,4.2,fair)));
    vec2 q=d.xz/(up+.12);float n=fbm(q*.6+uT*.0022),c=smoothstep(mix(.34,.50,fair),mix(.80,.80,fair),n)*smoothstep(0.,.12,up);
    col=mix(col,mix(vec3(.0125,.0168,.031),mix(vec3(.030,.052,.108),vec3(.20,.105,.090),side*.7),fair),c*mix(.85,.6,fair));
    vec2 s=vec2(atan(d.x,d.z)*90.,up*110.),f=fract(s)-.5;
    col+=vec3(.75,.85,1.)*step(.965,h21(floor(s)))*smoothstep(.13,.02,length(f))*fair*(1.-c)*smoothstep(.16,.6,up)*.35;
  }
  col*=mix(vec3(1.),uTint*2.2,.35)*mix(vec3(1.),vec3(.90,1.02,1.10),fair);
  col+=(h21(gl_FragCoord.xy)-.5)*.0012; // no bands in a slow gradient
  gl_FragColor=vec4(max(col,0.),1.);
}`;

export function makeBackdrop({ small }) {
  const uniforms = { uInv: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() }, uT: { value: 0 }, uFair: { value: 0 }, uTint: { value: new THREE.Color(0.5, 0.5, 0.5) } };
  const own = "uniform vec3 uEye;\n#define GROUND 150.\n";
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, vertexShader: own + VERT, fragmentShader: own + fragment(small ? 3 : 5), depthWrite: false, toneMapped: false, fog: false }));
  mesh.material.userData.outlineParameters = { visible: false };
  mesh.frustumCulled = false;
  mesh.renderOrder = 1000; // after everything solid, so that only what is left free is worked out
  mesh.onBeforeRender = (_r, _s, camera) => {
    uniforms.uInv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    uniforms.uEye.value.setFromMatrixPosition(camera.matrixWorld);
  };
  return {
    mesh,
    // fair: 0 rain .. 1 clear; tint: the light of the season
    set(t, fair, tint) {
      uniforms.uT.value = t;
      uniforms.uFair.value = fair;
      uniforms.uTint.value.copy(tint);
    },
  };
}
