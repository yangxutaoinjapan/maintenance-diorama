// The surface of things on the street: what stone, brick, asphalt, earth, glass and
// netting look like up close, the lamps that light them, the rooms behind lit windows,
// the wet road, and the soft dark where two things meet. Everything is worked out in
// the shaders from where a point lies, so there are no pictures to load.
import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

export const LAMPS = 20; // on a phone the eight nearest: lamps every surface knows about: street lamps, one for each site, the halls

const noiseOf = (small) => /* glsl */ `
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
uniform sampler2D uNoise;float vn(vec2 p){return textureLod(uNoise,(p+.5)/256.,0.).r;} // random numbers from a small picture, smoothed between
float fbm(vec2 p){return ${small ? "vn(p)*.64+vn(p*2.6+7.)*.36" : "vn(p)*.55+vn(p*2.13+7.)*.29+vn(p*4.7+19.)*.16"};}
// the city all round, as wet and polished things show it: dark sky, a warm horizon, windows across the way
vec3 night(vec3 d){
  float e=d.y;vec3 c=mix(vec3(.050,.056,.094),vec3(.010,.014,.030),smoothstep(0.,.75,e));
  c+=vec3(.16,.105,.062)*exp(-abs(e-.03)*7.);
  float a=atan(d.x,d.z)*9.;vec2 g=vec2(a,e*13.),i=floor(g),f=fract(g);
  float tall=.2+.5*h11(floor(a/3.)*1.7),on=step(.60,h21(i))*step(e,tall)*step(-.02,e);
  c+=on*smoothstep(.12,.2,f.x)*smoothstep(.88,.8,f.x)*smoothstep(.2,.3,f.y)*smoothstep(.85,.75,f.y)*mix(vec3(.75,.50,.27),vec3(.32,.42,.60),step(.8,h21(i+3.)));
  return c;
}`;

// names for the numbers in shapes.js
const SURFACES = /* glsl */ `
vec3 surface(int k,vec3 c,vec3 p,vec3 n,out float gloss,out float mirror){
  vec3 an=abs(n);vec2 q=an.y>.6?p.xz:an.x>an.z?p.zy:p.xy;float up=step(.6,an.y),side=1.-up;
  gloss=0.;mirror=0.;
  float fw=max(length(fwidth(q)),1e-4),near1=smoothstep(.35,.04,fw),near2=smoothstep(.09,.012,fw);
  float blot=fbm(q*.55+3.),grain=h21(floor(q*42.));
  float run=side*smoothstep(.45,.9,vn(vec2(q.x*2.6,q.y*.22)))*.16; // where rain has run down
  if(k==1){ // cut stone: courses, a joint, no two blocks quite alike
    vec2 b=vec2(1.06,.4);float r=floor(q.y/b.y);vec2 g=vec2(q.x/b.x+.5*mod(r,2.),q.y/b.y),f=fract(g);
    float j=max(1.-smoothstep(0.,.018/b.x+fw/b.x,min(f.x,1.-f.x)),1.-smoothstep(0.,.018/b.y+fw/b.y,min(f.y,1.-f.y)));
    c*=mix(1.,.86+.24*h21(floor(g)),side*near1)*(1.-.34*j*side*near1);c*=.86+.26*blot-run;c*=1.+(grain-.5)*.12*near2;
  }else if(k==2){ // brick
    vec2 b=vec2(.44,.15);float r=floor(q.y/b.y);vec2 g=vec2(q.x/b.x+.5*mod(r,2.),q.y/b.y),f=fract(g);
    float j=max(1.-smoothstep(0.,.05+fw/b.x,min(f.x,1.-f.x)),1.-smoothstep(0.,.10+fw/b.y,min(f.y,1.-f.y)));
    float h=h21(floor(g));vec3 a=c*mix(vec3(.72,.70,.74),vec3(1.22,1.10,1.0),h);
    c=mix(c*.96,mix(a,vec3(.36,.31,.28)*.7,j*.62),near1);c*=.84+.3*blot-run;
  }else if(k==3){ // concrete, with the marks of its formwork
    vec2 g=q/vec2(1.5,.95),f=fract(g);float j=1.-smoothstep(0.,.012+fw,min(min(f.x,1.-f.x)*1.5,min(f.y,1.-f.y)*.95));
    vec2 t=abs(fract(g*vec2(2.,1.)+vec2(0.,.5))-.5)*vec2(.75,.95);float tie=1.-smoothstep(.028,.036+fw,length(t));
    c*=.80+.36*blot-run;c*=1.-.26*j*near1*side-.4*tie*near2*side;c*=1.+(grain-.5)*.16*near2;
  }else if(k==4){ // asphalt after rain
    float g1=h21(floor(q*26.)),g2=h21(floor(q*11.+4.));c*=.72+.42*blot+(g1-.5)*.5*near2+(g2-.5)*.16*near1;
    float track=smoothstep(.5,.0,abs(abs(fract(q.y/2.55+.22)-.5)-.24)*3.);c*=1.-.16*track;
    float pud=smoothstep(.50,.62,fbm(q*vec2(.30,.62)+11.)+.05*track);gloss=.42+.58*pud;mirror=up*gloss;c*=1.-.45*pud;
  }else if(k==5){ // paving
    vec2 g=q/vec2(.54,.46),f=fract(g);float j=1.-smoothstep(0.,.03+fw*2.,min(f.x,min(1.-f.x,min(f.y,1.-f.y))));
    c*=mix(1.,.80+.36*h21(floor(g)),near1)*(1.-.3*j*near1)*(.84+.3*blot);c*=1.+(grain-.5)*.14*near2;gloss=.22+.2*smoothstep(.5,.7,blot);mirror=up*gloss*.8;
  }else if(k==6){ // earth: thin beds, grit, a darker damp band here and there
    float bend=.35*sin(q.x*.33)+.16*sin(q.x*.9+2.),bed=vn(vec2(q.x*.35,(q.y+bend)*4.2));
    c*=.62+.42*bed+.34*fbm(q*2.4);c*=1.-.22*side*smoothstep(.55,.8,vn(vec2(q.x*.2+9.,(q.y+bend)*1.1)));
    float peb=h21(floor(q*9.)),pr=length(fract(q*9.)-.5);c*=1.+near1*(step(.90,peb)*smoothstep(.42,.25,pr)*.7-step(peb,.08)*smoothstep(.45,.2,pr)*.4);
    c*=1.+(grain-.5)*.34*near2;
  }else if(k==7){ // painted or galvanised steel
    c*=.88+.2*vn(q*vec2(1.2,3.1))-run*.5;c*=1.+(vn(q*vec2(60.,3.))-.5)*.14*near2;gloss=.20;
  }else if(k==8){ // timber
    float g=vn(vec2(q.x*2.2,q.y*26.))*.6+vn(vec2(q.x*7.,q.y*70.))*.4;c*=.80+.4*g*near1+.1*(1.-near1)+.12*h11(floor(q.x/1.2));
  }else if(k==9){ // glass
    gloss=1.;c*=.42;
  }else if(k==10){ // leaves and grass
    float lv=vn(q*7.)*.6+vn(q*17.+n.xz*3.)*.4;c*=.62+.62*mix(.5,lv,near1);c*=.92+.2*vn(q*38.)*near2;
  }else if(k==11){ // glazed tile, polished stone
    c*=.88+.2*blot;gloss=.34;
  }else{c*=.93+.12*blot-run*.35;c*=1.+(grain-.5)*.07*near2;}
  return c;
}`;

const LIGHTS = /* glsl */ `
uniform vec4 uLamp[LAMPS];uniform vec3 uLampC[LAMPS];
vec3 lamps(vec3 p,vec3 n){
  vec3 s=vec3(0.);
  for(int i=0;i<LAMPS;i++){
    float r=uLamp[i].w;if(r<=0.)continue;
    vec3 d=uLamp[i].xyz-p;float l=dot(d,d);if(l>=r*r)continue;l=sqrt(l);float a=1.-l/r;
    s+=uLampC[i]*a*a*(.22+.78*max(0.,dot(n,d/max(l,.001))+.12))/(1.+l*l*.045);
  }
  return s;
}`;

export function makeLook({ small }) {
  const count = small ? 8 : LAMPS;
  // 256 by 256 random greys, made here: far cheaper to look up than to work out at every point
  const grey = new Uint8Array(65536);
  for (let i = 0, s = 7; i < grey.length; i++) grey[i] = ((s = (s * 16807) % 2147483647) / 2147483647) * 256;
  const noise = new THREE.DataTexture(grey, 256, 256, THREE.RedFormat);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping; noise.minFilter = noise.magFilter = THREE.LinearFilter; noise.needsUpdate = true;
  const U = { uNoise: { value: noise },
    uLamp: { value: Array.from({ length: count }, () => new THREE.Vector4(0, 0, 0, 0)) },
    uLampC: { value: Array.from({ length: count }, () => new THREE.Color(0, 0, 0)) },
    uMirror: { value: null }, uMirrorM: { value: new THREE.Matrix4() }, uMirrorOn: { value: 0 },
  };
  const head = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aS;varying vec4 vS;varying vec3 vP;varying vec3 vLN;varying vec3 vWN;varying vec3 vW;")
      .replace("#include <project_vertex>", `#include <project_vertex>
        vS=aS;vP=position;vLN=normal;
        #ifdef USE_INSTANCING
          vec4 wp=modelMatrix*instanceMatrix*vec4(transformed,1.);vWN=mat3(modelMatrix)*mat3(instanceMatrix)*normal;
        #else
          vec4 wp=modelMatrix*vec4(transformed,1.);vWN=mat3(modelMatrix)*normal;
        #endif
        vW=wp.xyz;`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec4 vS;varying vec3 vP;varying vec3 vLN;varying vec3 vWN;varying vec3 vW;\n${noiseOf(small)}`);
  };
  // every solid thing. veil: the netting on a scaffold
  function solid(mat, veil = false) {
    mat.onBeforeCompile = (s) => {
      head(s);
      s.fragmentShader = s.fragmentShader
        .replace("void main() {", `#define LAMPS ${count}\nuniform sampler2D uMirror;uniform mat4 uMirrorM;uniform float uMirrorOn;\n${SURFACES}\n${LIGHTS}\nvoid main() {`)
        .replace("#include <emissivemap_fragment>", `
          vec3 wn=normalize(vWN),wv=normalize(cameraPosition-vW);float gl,mi;
          ${veil ? `
          float hx=abs(vLN.x)>.5?vP.z:vP.x;float fwv=fwidth(hx)+fwidth(vP.y);
          float fold=.5+.5*sin(hx*5.1+sin(vP.y*.7+hx)*1.3),seam=smoothstep(.03+fwv,.0,abs(fract(hx/1.8)-.5)*1.8);
          vec2 mg=fract(vec2(hx,vP.y)*11.)-.5;float weave=smoothstep(.02,.2,min(abs(mg.x),abs(mg.y)));
          diffuseColor.rgb*=.72+.42*fold;gl=0.;mi=0.;
          float cl=smoothstep(.10,.02,fwv);diffuseColor.a*=mix(1.,1.18-.5*weave,cl)*(.86+.2*(1.-fold))+.22*seam;
          float warm=.35+.65*vn(vec2(hx*.8,vP.y*.62));totalEmissiveRadiance+=vec3(1.,.60,.27)*warm*(.20+.12*fold)*vS.x;
          ` : `
          int kind=int(vS.z+.5);diffuseColor.rgb=surface(kind,diffuseColor.rgb,vP,normalize(vLN),gl,mi);
          if(kind==9){ // panes never sit quite true, so each shows its own bit of the city
            vec2 cell=floor(vec2(abs(vLN.x)>.5?vP.z:vP.x,vP.y)/vec2(1.05,1.6));
            vec3 jn=normalize(wn+.055*(vec3(h21(cell),h21(cell+7.),h21(cell+13.))-.5));
            float fr=.20+.80*pow(1.-max(0.,dot(jn,wv)),3.);totalEmissiveRadiance+=night(reflect(-wv,jn))*fr*1.25;
          }else if(gl>0.){
            float fr=.04+.96*pow(1.-max(0.,dot(wn,wv)),4.);totalEmissiveRadiance+=night(reflect(-wv,wn))*fr*gl*.9;
          }
          if(mi>0.&&uMirrorOn>0.){ // the wet road doubles whatever is lit above it, drawn out towards you
            vec4 m=uMirrorM*vec4(vW,1.);vec2 uv=m.xy/m.w;vec3 r=vec3(0.);float ws=0.;
            float rip=(vn(vW.xz*vec2(3.,9.))-.5)*.010*(1.4-mi);
            for(int i=0;i<9;i+=${small ? 2 : 1}){float o=(float(i)-3.)*.0125*(1.35-mi);float w=1.-abs(float(i)-3.)/7.;r+=texture2D(uMirror,uv+vec2(rip*(1.+float(i)*.3),o)).rgb*w;ws+=w;}
            totalEmissiveRadiance+=min(r/ws,vec3(1.6))*mi*(.30+.55*pow(1.-max(0.,wv.y),2.))*uMirrorOn;
          }`}
          if(vW.y<-.2)diffuseColor.rgb*=vec3(1.,.86,.70); // no moon down here
          totalEmissiveRadiance+=diffuseColor.rgb*lamps(vW,wn);
          #include <emissivemap_fragment>`);
    };
    mat.customProgramCacheKey = () => (veil ? "street-veil" : "street-solid");
    return mat;
  }
  // a lit window: a room with a ceiling, a back wall, some furniture, sometimes a blind
  function room(mat) {
    mat.onBeforeCompile = (s) => {
      head(s);
      s.fragmentShader = s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
        {
          float k=floor(vS.w/10.),H=vS.w-k*10.,Wd=vS.z,sd=h11(k*1.37+floor(vP.y*.61)*3.1+Wd);
          vec3 N=normalize(vWN),T=normalize(cross(vec3(0,1,0),N)),D=normalize(vW-cameraPosition);
          vec3 d=vec3(dot(D,T),D.y,max(.02,-dot(D,N)));if(abs(d.x)<1e-3)d.x=1e-3;if(abs(d.y)<1e-3)d.y=1e-3;vec2 o=vS.xy;float dep=1.1+1.3*h11(k+4.);o=clamp(o,vec2(.002),vec2(Wd,H)-.002);
          float tb=dep/d.z,ts=((d.x>0.?Wd:0.)-o.x)/d.x,tv=((d.y>0.?H:0.)-o.y)/d.y;
          vec3 base=diffuseColor.rgb,c;float t=min(tb,min(ts,tv));vec3 q=vec3(o,0.)+d*t;float far=q.z/dep;
          if(tv<=ts&&tv<=tb){c=d.y>0.?base*(.92+1.5*step(.35,fract(q.x*1.1+.2))*step(.3,fract(q.z*1.6))*step(fract(q.z*1.6),.62)):base*.30;}
          else if(ts<=tb)c=base*(.50+.18*q.y/H);
          else{ // the back wall: shelves, a picture, somebody's coat stand
            c=base*(.60+.42*q.y/H);float cx=floor(q.x*2.3+k),tall=.22+.42*h11(cx+k*7.);
            c*=1.-(H<2.4?.62:.25)*step(q.y/H,H<2.4?tall:.30)*step(.42,h11(cx*3.1+k));
            vec2 pic=abs(vec2(fract(q.x*.8+h11(k))-.5,q.y/H-.68));c*=1.-.35*step(pic.x,.16)*step(pic.y,.10);
          }
          c*=mix(1.12,.62,far);
          float b=h11(k*2.9+1.),down=b<.34&&H<2.4?.25+.6*h11(k+9.):0.; // blinds, let down as far as people like
          if(o.y/H>1.-down){float sl=fract(o.y*11.),fs=fwidth(o.y*11.);c=mix(c*.35,base*.62,mix(smoothstep(.18,.4,sl),.8,smoothstep(.3,.9,fs)));}
          c*=.55+.62*h11(k*5.3+2.);
          vec2 e=min(o,vec2(Wd,H)-o);c*=.55+.45*smoothstep(0.,.10,min(e.x,e.y)); // the reveal
          diffuseColor.rgb=c*1.12;
        }`);
    };
    mat.customProgramCacheKey = () => "street-room";
    return mat;
  }

  // ---------- the wet road: what is lit above it, seen from below ----------
  const MIRROR = 1, mirrorRT = new THREE.WebGLRenderTarget(small ? 256 : 640, small ? 256 : 320, { type: THREE.HalfFloatType }), eye = new THREE.PerspectiveCamera(), bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  mirrorRT.texture.generateMipmaps = false;
  eye.layers.set(MIRROR);
  const F = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Vector3();
  U.uMirror.value = mirrorRT.texture;
  function reflect(renderer, scene, camera) {
    camera.updateMatrixWorld();
    P.setFromMatrixPosition(camera.matrixWorld); camera.getWorldDirection(F);
    eye.position.set(P.x, -P.y, P.z); eye.up.set(0, 1, 0);
    Q.set(P.x + F.x, -(P.y + F.y), P.z + F.z); eye.lookAt(Q);
    // the picture is flipped top to bottom against the camera's own, which the matrix below takes care of
    eye.updateMatrixWorld(); eye.matrixWorldInverse.copy(eye.matrixWorld).invert();
    eye.projectionMatrix.copy(camera.projectionMatrix); eye.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    // an off-centre view leans the other way in a mirror
    eye.projectionMatrix.elements[9] *= -1; eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    U.uMirrorM.value.copy(bias).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
    const bg = scene.background, sh = renderer.shadowMap.autoUpdate, rt = renderer.getRenderTarget(), on = U.uMirrorOn.value;
    scene.background = null; renderer.shadowMap.autoUpdate = false; U.uMirrorOn.value = 0;
    renderer.setRenderTarget(mirrorRT); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, eye);
    renderer.setRenderTarget(rt); scene.background = bg; renderer.shadowMap.autoUpdate = sh; U.uMirrorOn.value = on;
  }

  // ---------- after the picture is drawn: the dark where things meet, then the grade ----------
  const N = small ? 12 : 14;
  const vert = "varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}";
  const aoMat = new THREE.ShaderMaterial({
    uniforms: { tDepth: { value: null }, uInv: { value: new THREE.Matrix4() }, uProj: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2() } }, vertexShader: vert, depthTest: false, depthWrite: false,
    fragmentShader: `varying vec2 vUv;uniform sampler2D tDepth;uniform mat4 uInv,uProj;uniform vec2 uPx;
      vec3 at(vec2 u){vec4 p=uInv*vec4(u*2.-1.,texture2D(tDepth,u).x*2.-1.,1.);return p.xyz/p.w;}
      void main(){
        float z=texture2D(tDepth,vUv).x;if(z>=.99999){gl_FragColor=vec4(1.);return;}
        vec3 p=at(vUv),l=at(vUv-vec2(uPx.x,0.)),r=at(vUv+vec2(uPx.x,0.)),d=at(vUv-vec2(0.,uPx.y)),u=at(vUv+vec2(0.,uPx.y));
        vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p,dy=abs(d.z-p.z)<abs(u.z-p.z)?p-d:u-p,n=normalize(cross(dx,dy));
        float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,s=0.,w=0.;
        for(int k=${small ? 1 : 0};k<2;k++){float R=k==0?.55:2.1;vec2 rr=R*vec2(uProj[0][0],uProj[1][1])*.5/-p.z;if(rr.y<uPx.y*1.2)continue;
          for(int i=0;i<${N / 2};i++){float f=(float(i)+.5)/${(N / 2).toFixed(1)},t=a+float(i)*2.399963+float(k);vec2 q=vUv+vec2(cos(t),sin(t))*sqrt(f)*rr;
            vec3 v=at(q)-p;float m=length(v);s+=max(0.,dot(n,v/max(m,1e-4))-.10)*smoothstep(R*1.6,R*.5,m);w+=1.;}}
        gl_FragColor=vec4(w>0.?clamp(1.-1.75*s/w,0.,1.):1.);
      }`,
  });
  const aoRT = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }), quad = new FullScreenQuad(aoMat);
  const mix = new THREE.ShaderMaterial({
    uniforms: { tScene: { value: null }, tAO: { value: aoRT.texture }, tDepth: { value: null }, uPx: { value: new THREE.Vector2() }, uAO: { value: 1 }, uNF: { value: new THREE.Vector2(0.5, 900) } }, vertexShader: vert, depthTest: false, depthWrite: false,
    fragmentShader: `varying vec2 vUv;uniform sampler2D tScene,tAO,tDepth;uniform vec2 uPx,uNF;uniform float uAO;
      float lz(vec2 u){float z=texture2D(tDepth,u).x*2.-1.;return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x));}
      void main(){
        vec3 c=texture2D(tScene,vUv).rgb;float z0=lz(vUv),s=0.,w=0.;
        for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){vec2 u=vUv+(vec2(x,y)-.5)*uPx;float k=1./(1.+abs(lz(u)-z0)*3.);s+=texture2D(tAO,u).r*k;w+=k;}
        float lum=dot(c,vec3(.2126,.7152,.0722)),ao=mix(1.,s/w,uAO*(1.-smoothstep(.45,1.1,lum)));
        c*=mix(vec3(ao*ao,ao*ao*1.01,mix(ao,ao*ao,.7)),vec3(1.),0.);
        lum=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(lum),c,.94);
        c=mix(c*vec3(.94,.98,1.07),c*vec3(1.05,1.0,.93),smoothstep(.02,.42,lum)); // blue in the dark, warm in the light
        gl_FragColor=vec4(clamp(c,0.,4.),1.); // a stray bright dot must not set the whole sky alight
      }`,
  });
  return {
    U, solid, room, reflect, MIRROR,
    // list: [x, y, z, reach, colour, strength]; when there are more than fit, those nearest to where the camera looks
    lamps(list, at) {
      const on = list.filter((q) => q[5] > 0.001);
      if (on.length > count) on.sort((a, b) => Math.hypot(a[0] - at.x, a[1] - at.y) - a[3] * 0.5 - Math.hypot(b[0] - at.x, b[1] - at.y) + b[3] * 0.5);
      for (let i = 0; i < count; i++) { const q = on[i]; if (!q) { U.uLamp.value[i].w = 0; continue; } U.uLamp.value[i].set(q[0], q[1], q[2], q[3]); U.uLampC.value[i].set(q[4]).multiplyScalar(q[5]); }
    },
    size(w, h) { aoRT.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1)); aoMat.uniforms.uPx.value.set(1 / w, 1 / h); mix.uniforms.uPx.value.set(2 / w, 2 / h); },
    // from: the drawn scene with its depth; to: where the finished picture goes
    finish(renderer, from, to, camera) {
      aoMat.uniforms.tDepth.value = mix.uniforms.tDepth.value = from.depthTexture; aoMat.uniforms.uInv.value.copy(camera.projectionMatrixInverse); aoMat.uniforms.uProj.value.copy(camera.projectionMatrix);
      mix.uniforms.uNF.value.set(camera.near, camera.far); mix.uniforms.tScene.value = from.texture;
      quad.material = aoMat; renderer.setRenderTarget(aoRT); quad.render(renderer);
      quad.material = mix; renderer.setRenderTarget(to); quad.render(renderer);
    },
  };
}
