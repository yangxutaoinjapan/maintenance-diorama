// The surface of things on the street: what stone, brick, asphalt, earth, glass and
// netting look like up close, the lamps that light them, the rooms behind lit windows,
// the wet road, and the soft dark where two things meet. Everything is worked out in
// the shaders from where a point lies, so there are no pictures to load.
import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

export const LAMPS = 20; // on a phone the eight nearest: lamps every surface knows about: street lamps, one for each site, the halls

// The room the model stands in, as polished things show it: a dark studio with a wide lamp over the left
// shoulder, a tall strip on the right, one behind, and the light floor in front. One function, used both for the
// environment light (scene.js makes a picture of it) and for the reflections in the panes.
export const STUDIO = /* glsl */ `
float slab(vec3 d,vec3 c,vec2 half_,float soft){ // a lamp seen in direction c, half_ wide and high
  float f=dot(d,c);if(f<=.05)return 0.;vec3 u=normalize(cross(vec3(0,1,0),c)),v=cross(c,u);vec2 p=vec2(dot(d,u),dot(d,v))/f;
  vec2 e=smoothstep(half_+soft,half_-soft,abs(p));return e.x*e.y;
}
vec3 studio(vec3 d,float fair){
  vec3 c=mix(vec3(.030,.034,.040),mix(vec3(.052,.056,.064),vec3(.125,.118,.110),fair),smoothstep(-.35,.25,d.y));
  c=mix(c,mix(vec3(.030,.034,.042),vec3(.060,.060,.064),fair),smoothstep(.15,.95,d.y));
  c+=vec3(1.,.93,.84)*mix(1.6,7.5,fair)*slab(d,normalize(vec3(-.62,.62,.48)),vec2(.42,.30),.10)*(.55+.45*smoothstep(.2,.9,d.y));
  c+=vec3(.80,.90,1.)*mix(1.5,2.4,fair)*slab(d,normalize(vec3(.92,.30,.26)),vec2(.13,.62),.07);
  c+=vec3(.86,.93,1.)*mix(2.2,3.4,fair)*slab(d,normalize(vec3(.12,.50,-.86)),vec2(1.1,.12),.07);
  c+=vec3(1.,.95,.88)*mix(.10,.55,fair)*slab(d,normalize(vec3(-.12,.22,.97)),vec2(1.5,.10),.09); // a long low one in front: the streak across the panes
  return c;
}`;
const noiseOf = (small) => /* glsl */ `
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
uniform sampler2D uNoise;uniform float uFair;float vn(vec2 p){return textureLod(uNoise,(p+.5)/256.,0.).r;} // random numbers from a small picture, smoothed between
float fbm(vec2 p){return ${small ? "vn(p)*.64+vn(p*2.6+7.)*.36" : "vn(p)*.55+vn(p*2.13+7.)*.29+vn(p*4.7+19.)*.16"};}
${STUDIO}
// the bars that divide a pane: x along the wall, w how wide a point is there
float bars(float x,float every,float t,float w){float d=abs(fract(x/every+.5)-.5)*every;return (1.-smoothstep(t,t+w,d))*min(1.,t*2.5/max(w,1e-4));}`;

// names for the numbers in shapes.js. rough, metal: how it takes the light; bump: how high a point stands, for the relief
const SURFACES = /* glsl */ `
vec3 surface(int k,vec3 c,vec3 p,vec3 n,out float rough,out float metal,out float bump,out float mirror){
  vec3 an=abs(n);vec2 q=an.y>.6?p.xz:an.x>an.z?p.zy:p.xy;float up=step(.6,an.y),side=1.-up;
  rough=.62;metal=0.;bump=0.;mirror=0.;
  float fw=max(length(fwidth(q)),1e-4),near1=smoothstep(.35,.04,fw),near2=smoothstep(.09,.012,fw);
  float blot=fbm(q*.55+3.),grain=h21(floor(q*42.)),fine=vn(q*31.)*.6+vn(q*74.+3.)*.4;
  float run=side*smoothstep(.45,.9,vn(vec2(q.x*2.6,q.y*.22)))*.07; // where rain has run down
  if(k==1){ // cut stone: courses, a joint, no two blocks quite alike
    vec2 b=vec2(1.06,.4);float r=floor(q.y/b.y);vec2 g=vec2(q.x/b.x+.5*mod(r,2.),q.y/b.y),f=fract(g);
    float j=max(1.-smoothstep(0.,.014/b.x+fw/b.x,min(f.x,1.-f.x)),1.-smoothstep(0.,.014/b.y+fw/b.y,min(f.y,1.-f.y)));
    c*=mix(1.,.90+.18*h21(floor(g)),side*near1)*(1.-.45*j*side*near1);c*=.92+.14*blot-run;c*=1.+(fine-.5)*.16*near2;rough=.70+.14*fine;bump=-.012*j*side+.0035*fine;
  }else if(k==2){ // brick
    vec2 b=vec2(.44,.15);float r=floor(q.y/b.y);vec2 g=vec2(q.x/b.x+.5*mod(r,2.),q.y/b.y),f=fract(g);
    float j=max(1.-smoothstep(0.,.05+fw/b.x,min(f.x,1.-f.x)),1.-smoothstep(0.,.10+fw/b.y,min(f.y,1.-f.y)));
    float h=h21(floor(g));vec3 a=c*mix(vec3(.74,.72,.74),vec3(1.16,1.08,1.0),h);
    c=mix(c*.96,mix(a,vec3(.30,.27,.25)*.7,j*.62),near1);c*=.90+.18*blot-run;rough=.82;bump=-.010*j;
  }else if(k==3){ // fair-faced concrete, with the marks of its formwork
    vec2 g=q/vec2(1.5,.95),f=fract(g);float j=1.-smoothstep(0.,.010+fw,min(min(f.x,1.-f.x)*1.5,min(f.y,1.-f.y)*.95));
    vec2 t=abs(fract(g*vec2(2.,1.)+vec2(0.,.5))-.5)*vec2(.75,.95);float tie=1.-smoothstep(.024,.030+fw,length(t));
    c*=.86+.24*blot-run;c*=1.-.34*j*near1*side-.5*tie*near2*side;c*=1.+(fine-.5)*.14*near2;rough=.80;bump=-.010*j*side-.016*tie*side+.003*fine;
  }else if(k==4){ // asphalt: dry on a clear evening, puddles after rain
    float g1=h21(floor(q*26.)),g2=h21(floor(q*11.+4.));c*=.80+.30*blot+(g1-.5)*.55*near2+(g2-.5)*.14*near1;
    float track=smoothstep(.5,.0,abs(abs(fract(q.y/2.55+.22)-.5)-.24)*3.);c*=1.+.10*track;
    float wet=1.-uFair,pud=smoothstep(.50,.62,fbm(q*vec2(.30,.62)+11.)+.05*track)*wet;rough=mix(.78-.10*track,mix(.62,.50,pud),wet);mirror=up*(.10+.32*wet+.50*pud);c*=1.-.30*wet-.35*pud;bump=.006*g1*(1.-pud);
  }else if(k==5){ // paving: sawn granite, laid tight
    vec2 g=q/vec2(1.08,.46);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g);float j=1.-smoothstep(0.,.012+fw*1.6,min(min(f.x,1.-f.x)*1.08,min(f.y,1.-f.y)*.46));
    float one=h21(floor(g));c*=mix(1.,.86+.26*one,near1)*(1.-.42*j*near1)*(.92+.14*blot);c*=1.+(fine-.5)*.24*near2+(grain-.5)*.10*near2;
    rough=mix(.58-.16*one,.30,1.-uFair);mirror=up*mix(.10,.34,1.-uFair)*(.7+.6*one);bump=-.006*j+.0016*fine;
  }else if(k==6){ // the cut: dark honed stone in thin beds, a glint of mineral here and there
    float bend=.30*sin(q.x*.21)+.12*sin(q.x*.63+2.),y=q.y+bend*side,bed=vn(vec2(q.x*.12,y*5.2)),thin=vn(vec2(q.x*.30+5.,y*23.));
    float l=dot(c,vec3(.30,.55,.15));c=mix(vec3(.020,.0215,.0245),vec3(.066,.066,.070),clamp(l*3.6,0.,1.));
    c*=.62+.62*bed+.30*(thin-.5)*near1;float vein=smoothstep(.020,.0,abs(vn(vec2(q.x*.17+q.y*.32,q.y*.62-q.x*.10))-.5))*side;c+=vec3(.024,.022,.019)*vein*near1;
    float fl=h21(floor(q*34.));c+=vec3(.20,.19,.17)*step(.992,fl)*near2+vec3(.03)*(grain-.5)*near2;
    rough=.44-.12*bed;bump=.0012*thin;
  }else if(k==7){ // satin metal
    float br=vn(q*vec2(60.,3.));c=mix(c,vec3(dot(c,vec3(.333))),.25);c*=.94+.12*vn(q*vec2(1.2,3.1))-run*.4;c*=1.+(br-.5)*.10*near2;rough=.36+.10*br*near2;metal=.82;
  }else if(k==8){ // oiled timber
    float g=vn(vec2(q.x*2.2,q.y*26.))*.6+vn(vec2(q.x*7.,q.y*70.))*.4;c*=.78+.40*g*near1+.1*(1.-near1)+.12*h11(floor(q.x/1.2));c*=.86;rough=.52+.2*g;bump=.003*g;
  }else if(k==9){ // coated glass
    c=c*.55+.012;rough=.07;metal=.62;
  }else if(k==10){ // leaves and grass
    float lv=vn(q*7.)*.6+vn(q*17.+n.xz*3.)*.4;float l=dot(c,vec3(.25,.6,.15));c=mix(vec3(l)*vec3(1.0,1.04,.82),c,.72);c*=.80+.80*mix(.5,lv,near1);c*=.82+.36*vn(q*38.)*near2;rough=.92;bump=.05*lv+.02*vn(q*38.);
  }else if(k==11){ // pale sawn stone and glazed tile
    vec2 g=q/vec2(1.5,.8);float j=1.-smoothstep(0.,.010+fw,min(fract(g.x),1.-fract(g.x))*1.5);c*=.94+.10*blot-run*.6;c*=1.-.30*j*near1*side;c*=1.+(fine-.5)*.08*near2;rough=.46+.08*fine;
  }else if(k==12){ // lacquer
    rough=.20;metal=.35;c*=.96+.06*blot;
  }else{c*=.96+.07*blot-run*.35;c*=1.+(grain-.5)*.05*near2;rough=.58;}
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
  const count = small ? 7 : LAMPS;
  // 256 by 256 random greys, made here: far cheaper to look up than to work out at every point
  const grey = new Uint8Array(65536);
  for (let i = 0, s = 7; i < grey.length; i++) grey[i] = ((s = (s * 16807) % 2147483647) / 2147483647) * 256;
  const noise = new THREE.DataTexture(grey, 256, 256, THREE.RedFormat);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping; noise.minFilter = noise.magFilter = THREE.LinearFilter; noise.needsUpdate = true;
  const U = { uNoise: { value: noise }, uFair: { value: 1 },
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
        .replace("void main() {", `#define LAMPS ${count}\nuniform sampler2D uMirror;uniform mat4 uMirrorM;uniform float uMirrorOn;\n${SURFACES}\n${LIGHTS}
vec3 relief(vec3 N,float h,vec3 P){ // stand the normal up or down by how the height changes from one point to the next
  vec3 sx=dFdx(P),sy=dFdy(P),r1=cross(sy,N),r2=cross(N,sx);float det=dot(sx,r1);
  vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);vec3 v=abs(det)*N-g;float l=dot(v,v);return l>1e-22?v/sqrt(l):N;}
void main() {`)
        .replace("#include <color_fragment>", `#include <color_fragment>
          vec3 wn=normalize(vWN),wv=normalize(cameraPosition-vW);float sR=.9,sM=0.,sB=0.,mi=0.;int kind=0;
          ${veil ? `
          float hx=abs(vLN.x)>.5?vP.z:vP.x;float fwv=fwidth(hx)+fwidth(vP.y);
          float fold=.5+.5*sin(hx*5.1+sin(vP.y*.7+hx)*1.3),seam=smoothstep(.03+fwv,.0,abs(fract(hx/1.8)-.5)*1.8);
          vec2 mg=fract(vec2(hx,vP.y)*11.)-.5;float weave=smoothstep(.02,.2,min(abs(mg.x),abs(mg.y)));
          diffuseColor.rgb*=.72+.42*fold;
          float cl=smoothstep(.10,.02,fwv);diffuseColor.a*=mix(1.,1.18-.5*weave,cl)*(.86+.2*(1.-fold))+.22*seam;` : `
          kind=int(vS.z+.5);diffuseColor.rgb=surface(kind,diffuseColor.rgb,vP,normalize(vLN),sR,sM,sB,mi);
          if(kind==9){ // thin bars between the panes, which make a storey the size of a storey
            vec2 gq=abs(vLN.x)>abs(vLN.z)?vP.zy:vP.xy;float fw=fwidth(gq.x)+fwidth(gq.y),m=max(bars(gq.x,.525,.016,fw),bars(gq.y+.45,1.6,.016,fw)*.8);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17),m);sR=mix(sR,.4,m);}`}`)
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor=sR;")
        .replace("#include <metalnessmap_fragment>", "float metalnessFactor=sM;")
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
          ${veil ? "" : `
          if(kind==9){ // panes never sit quite true; and they lean a little, so that they look up at the lamps and not at the floor
            vec2 cell=floor(vec2(abs(vLN.x)>.5?vP.z:vP.x,vP.y+.45)/vec2(1.05,1.6));
            vec3 jn=normalize(wn+vec3(0.,.30,0.)+.026*(vec3(h21(cell),h21(cell+7.),h21(cell+13.))-.5));normal=normalize((viewMatrix*vec4(jn,0.)).xyz);
          }${small ? "" : "else if(sB!=0.){float fwr=length(fwidth(vW));normal=relief(normal,sB*smoothstep(.10,.02,fwr),-vViewPosition);}"}`}`)
        .replace("#include <emissivemap_fragment>", `
          ${veil ? "float warm=.35+.65*vn(vec2(hx*.8,vP.y*.62));totalEmissiveRadiance+=vec3(1.,.66,.36)*warm*(.13+.08*fold)*vS.x;" : `
          if(mi>0. && uMirrorOn>0.){ // smooth ground doubles whatever is lit above it, drawn out towards you
            vec4 m=uMirrorM*vec4(vW,1.);vec2 uv=m.xy/m.w;vec3 r=vec3(0.);float ws=0.;
            float rip=(vn(vW.xz*vec2(3.,9.))-.5)*.008*(1.4-mi);
            for(int i=0;i<9;i+=${small ? 2 : 1}){float o=(float(i)-3.)*.0125*(1.35-mi);float w=1.-abs(float(i)-3.)/7.;r+=texture2D(uMirror,uv+vec2(rip*(1.+float(i)*.3),o)).rgb*w;ws+=w;}
            totalEmissiveRadiance+=min(r/ws,vec3(1.6))*mi*(.30+.55*pow(clamp(1.-wv.y,0.,1.),2.))*uMirrorOn;
          }`}
          totalEmissiveRadiance+=diffuseColor.rgb*(1.-metalnessFactor*.6)*lamps(vW,wn);
          #include <emissivemap_fragment>`)
        .replace("#include <opaque_fragment>", "#include <opaque_fragment>\nif(any(isnan(gl_FragColor))||any(isinf(gl_FragColor)))gl_FragColor=vec4(0.,0.,0.,1.); // one bad point would spread over the picture");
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
          // more light under the lamps than at the desks, a cooler or warmer room now and then
          c*=mix(.62,1.25,smoothstep(0.,1.,q.y/H));c*=mix(vec3(1.),mix(vec3(1.08,.96,.80),vec3(.90,.99,1.10),h11(k*7.7)),.55);c*=.52+.75*h11(k*3.1+8.);
          float fw=fwidth(vS.x)+fwidth(vS.y),m=max(bars(vS.x,.525,.016,fw),bars(vS.y-.62,9.,.014,fw));c=mix(c,vec3(.030,.031,.034),m*.92);
          vec3 jn=normalize(N+vec3(0.,.30,0.)+.03*(vec3(h11(k),h11(k+3.),h11(k+5.))-.5));float fr=.07+.60*pow(clamp(1.-dot(jn,-D),0.,1.),4.);
          diffuseColor.rgb=c*1.05+studio(reflect(D,jn),uFair)*fr*.42;
        }`);
    };
    mat.customProgramCacheKey = () => "street-room";
    return mat;
  }

  // ---------- two mirrors: the smooth ground of the square shows what is lit above it, the studio floor shows the block ----------
  const MIRROR = 1, BLOCK = 2, bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const F = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Vector3();
  function makeMirror(layer, w, h) {
    const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }), eye = new THREE.PerspectiveCamera(), matrix = new THREE.Matrix4();
    rt.texture.generateMipmaps = false;
    eye.layers.set(layer);
    return {
      texture: rt.texture, matrix,
      // y: how high the mirror lies
      draw(renderer, scene, camera, y = 0) {
        camera.updateMatrixWorld();
        P.setFromMatrixPosition(camera.matrixWorld); camera.getWorldDirection(F);
        eye.position.set(P.x, 2 * y - P.y, P.z); eye.up.set(0, 1, 0);
        Q.set(P.x + F.x, 2 * y - P.y - F.y, P.z + F.z); eye.lookAt(Q);
        // the picture is flipped top to bottom against the camera's own, which the matrix below takes care of
        eye.updateMatrixWorld(); eye.matrixWorldInverse.copy(eye.matrixWorld).invert();
        eye.projectionMatrix.copy(camera.projectionMatrix);
        // an off-centre view leans the other way in a mirror
        eye.projectionMatrix.elements[9] *= -1; eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
        matrix.copy(bias).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
        const bg = scene.background, sh = renderer.shadowMap.autoUpdate, was = renderer.getRenderTarget(), on = U.uMirrorOn.value;
        scene.background = null; renderer.shadowMap.autoUpdate = false; U.uMirrorOn.value = 0;
        renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, eye);
        renderer.setRenderTarget(was); scene.background = bg; renderer.shadowMap.autoUpdate = sh; U.uMirrorOn.value = on;
      },
    };
  }
  const wet = makeMirror(MIRROR, small ? 256 : 640, small ? 256 : 320), floor = makeMirror(BLOCK, small ? 256 : 720, small ? 384 : 405);
  U.uMirror.value = wet.texture; U.uMirrorM.value = wet.matrix;

  // ---------- after the picture is drawn: the dark where things meet, then the grade ----------
  const N = small ? 12 : 14;
  const vert = "varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}";
  const aoMat = new THREE.ShaderMaterial({
    uniforms: { tDepth: { value: null }, uInv: { value: new THREE.Matrix4() }, uProj: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2() } }, vertexShader: vert, depthTest: false, depthWrite: false,
    fragmentShader: `varying vec2 vUv;uniform sampler2D tDepth;uniform mat4 uInv,uProj;uniform vec2 uPx;
      vec3 at(vec2 u){vec4 p=uInv*vec4(u*2.-1.,texture2D(tDepth,u).x*2.-1.,1.);return p.xyz/p.w;}
      void main(){
        float z=texture2D(tDepth,vUv).x;if(z>=.99999){gl_FragColor=vec4(1.,0.,0.,1.);return;}
        vec3 p=at(vUv),l=at(vUv-vec2(uPx.x,0.)),r=at(vUv+vec2(uPx.x,0.)),d=at(vUv-vec2(0.,uPx.y)),u=at(vUv+vec2(0.,uPx.y));
        vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p,dy=abs(d.z-p.z)<abs(u.z-p.z)?p-d:u-p,n=normalize(cross(dx,dy));
        float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,s=0.,w=0.;
        for(int k=${small ? 1 : 0};k<2;k++){float R=k==0?.55:2.1;vec2 rr=R*vec2(uProj[0][0],uProj[1][1])*.5/-p.z;if(rr.y<uPx.y*1.2)continue;
          for(int i=0;i<${N / 2};i++){float f=(float(i)+.5)/${(N / 2).toFixed(1)},t=a+float(i)*2.399963+float(k);vec2 q=vUv+vec2(cos(t),sin(t))*sqrt(f)*rr;
            vec3 v=at(q)-p;float m=length(v);s+=max(0.,dot(n,v/max(m,1e-4))-.10)*smoothstep(R*1.6,R*.5,m);w+=1.;}}
        // an edge that sticks out catches the light: made things never have quite sharp corners
        vec3 e=(l+r-2.*p)*step(abs(l.z+r.z-2.*p.z),.9)+(d+u-2.*p)*step(abs(d.z+u.z-2.*p.z),.9);
        float edge=clamp(-dot(e,n)/(length(dx)+length(dy))*1.3,0.,1.);
        gl_FragColor=vec4(w>0.?clamp(1.-1.9*s/w,0.,1.):1.,edge,0.,1.);
      }`,
  });
  const aoRT = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }), quad = new FullScreenQuad(aoMat);
  const mix = new THREE.ShaderMaterial({
    uniforms: { tScene: { value: null }, tAO: { value: aoRT.texture }, tDepth: { value: null }, uPx: { value: new THREE.Vector2() }, uNF: { value: new THREE.Vector2(0.5, 900) }, uFocus: { value: new THREE.Vector2(100, 0) }, uFair: U.uFair }, vertexShader: vert, depthTest: false, depthWrite: false,
    fragmentShader: `varying vec2 vUv;uniform sampler2D tScene,tAO,tDepth;uniform vec2 uPx,uNF,uFocus;uniform float uFair;
      float lz(vec2 u){float z=texture2D(tDepth,u).x*2.-1.;return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x));}
      float coc(float z){return z>uNF.y*.9?0.:clamp((abs(z-uFocus.x)/uFocus.x-.16)*2.6,0.,1.)*uFocus.y;}
      void main(){
        vec3 c=texture2D(tScene,vUv).rgb;float z0=lz(vUv),s=0.,w=0.,g=0.;
        for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){vec2 u=vUv+(vec2(x,y)-.5)*uPx;float k=1./(1.+abs(lz(u)-z0)*3.);vec2 t=texture2D(tAO,u).rg;s+=t.r*k;w+=k;g+=t.g*k*step(0.,1.5-abs(float(x)-.5)-abs(float(y)-.5));}
        ${small ? "" : `float b=coc(z0);if(b>.02){ // what lies far behind goes soft, as in a close picture of a small thing
          vec3 m=c;float n=1.,j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832;
          for(int i=0;i<16;i++){float f=(float(i)+.5)/16.,t=j+float(i)*2.399963;vec2 u=vUv+vec2(cos(t),sin(t))*sqrt(f)*b*uPx*3.4;float k=smoothstep(0.,.25,coc(lz(u))+.02);m+=min(texture2D(tScene,u).rgb,vec3(3.))*k;n+=k;}
          c=m/n;}`}
        float lum=dot(c,vec3(.2126,.7152,.0722)),ao=mix(1.,s/w,1.-smoothstep(.55,1.3,lum));
        c*=mix(vec3(ao*ao*ao,ao*ao*ao,ao*ao),vec3(ao),.35);
        c+=c*g*${small ? ".04" : ".10"}*mix(.7,1.,uFair)*step(z0,uNF.y*.9);
        lum=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(lum),c,.95);
        c=mix(c*vec3(.97,.99,1.03),c*vec3(1.03,1.0,.955),smoothstep(.02,.42,lum)*uFair);
        vec2 v=(vUv-.5)*vec2(1.,.9);c*=1.-.42*smoothstep(.10,.62,dot(v,v)*1.7);
        if(!(dot(c,vec3(1.))<1e4))c=vec3(0.);
        gl_FragColor=vec4(clamp(c,0.,4.),1.); // a stray bright dot must not set the whole sky alight
      }`,
  });
  return {
    U, solid, room, wet, floor, MIRROR, BLOCK, focus: mix.uniforms.uFocus.value,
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
