"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";

/* ---------- shared sky + noise GLSL ---------- */
const NOISE = /* glsl */ `
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*vnoise(p); p=p*2.03+17.1; a*=.5; } return s; }
`;
const SKY = /* glsl */ `
uniform vec3 uSun; uniform float uTime;
vec3 skyColor(vec3 d){
  float h = clamp(d.y, 0., 1.);
  float sd = max(dot(d, uSun), 0.);
  vec3 zenith = vec3(.012,.055,.115);
  vec3 mid = vec3(.07,.22,.34);
  vec3 hor = mix(vec3(.13,.33,.43), vec3(1.,.55,.30), pow(sd, 8.));
  vec3 col = mix(hor, mid, pow(h, .42));
  col = mix(col, zenith, pow(h, .9));
  col += vec3(1.,.50,.22) * pow(sd, 90.) * .7 + vec3(1.,.62,.32) * pow(sd, 14.) * .18;
  col += vec3(1.,.93,.78) * smoothstep(.99955, .99985, sd) * 9.;
  if(d.y > .01){
    vec2 uv = d.xz / (d.y + .22) * 1.6 + vec2(uTime*.006, 0.);
    float c = smoothstep(.48, .78, fbm(uv)) * smoothstep(.01, .22, d.y);
    vec3 cc = mix(vec3(.30,.36,.44), vec3(1.,.66,.42), pow(sd, 1.4)*.9 + .1);
    col = mix(col, cc, c * .75);
  }
  return col;
}
`;

const SKY_VERT = /* glsl */ `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`;
const SKY_FRAG = /* glsl */ `varying vec3 vDir; ${NOISE} ${SKY}
void main(){
  gl_FragColor = vec4(skyColor(normalize(vDir)), 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

const OCEAN_VERT = /* glsl */ `
uniform float uTime; uniform float uShip; uniform vec4 uW[8]; uniform float uOm[8];
varying vec3 vW;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.);
  vec2 p = w.xz + vec2(uShip, 0.);
  float h = 0.;
  for(int i=0;i<3;i++){ h += uW[i].w * sin(uW[i].z * dot(uW[i].xy, p) - uOm[i]*uTime); }
  w.y += h;
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const OCEAN_FRAG = /* glsl */ `
uniform float uShip; uniform vec4 uW[8]; uniform float uOm[8];
varying vec3 vW;
${NOISE} ${SKY}
void waves(vec2 p, out float h, out vec2 g){
  h = 0.; g = vec2(0.);
  for(int i=0;i<8;i++){
    vec2 d = uW[i].xy; float k = uW[i].z; float a = uW[i].w;
    float ph = k*dot(d,p) - uOm[i]*uTime; float s = sin(ph), c = cos(ph);
    if(i<3){ h += a*s; g += a*k*c*d; }
    else { float e = exp(s-1.); h += a*e; g += a*k*c*e*d; }
  }
}
void main(){
  vec2 p = vW.xz + vec2(uShip, 0.);
  float h; vec2 g; waves(p, h, g);
  float dist = length(vW - cameraPosition);
  vec3 N = normalize(vec3(-g.x, 1., -g.y));
  N = normalize(mix(N, vec3(0.,1.,0.), clamp(dist/1500., 0., .75)));
  vec3 V = normalize(cameraPosition - vW);
  float NV = max(dot(N, V), 0.);
  float F = .02 + .98*pow(1. - NV, 5.);
  vec3 R = reflect(-V, N); R.y = max(R.y, .012);
  vec3 refl = skyColor(normalize(R));
  vec3 deep = vec3(.010,.075,.105); vec3 shallow = vec3(.035,.30,.32);
  float crest = clamp(h*.32 + .5, 0., 1.);
  vec3 body = mix(deep, shallow, crest*crest*.8);
  float sss = pow(max(dot(normalize(vec3(uSun.x,.25,uSun.z)), -V), 0.), 3.) * crest * .5;
  body += vec3(.05,.34,.30) * sss;
  vec3 col = mix(body, refl, F);
  col += vec3(1.,.78,.5) * pow(max(dot(R, uSun), 0.), 380.) * 5.0;
  col += vec3(1.,.6,.32) * pow(max(dot(R, uSun), 0.), 40.) * .35;
  // ship-space foam: hull wash + wake
  float behind = -(vW.x + 62.);
  float wake = 0.;
  if(behind > 0.){
    float wd = 9. + behind*.13; float lat = abs(vW.z)/wd;
    float core = (1.-smoothstep(0.,1.,lat)) * exp(-behind/120.);
    float edge = smoothstep(.55,.86,lat) * (1.-smoothstep(.86,1.,lat)) * exp(-behind/170.);
    wake = max(core*.55, edge*.9);
  }
  float hull = (1.-smoothstep(11.,16.,abs(vW.z))) * (1.-smoothstep(58.,68.,abs(vW.x))) * smoothstep(8.,10.5,abs(vW.z));
  vec2 fp = vW.xz*.32 + vec2(uTime*.35, 0.);
  float n = fbm(fp);
  float foam = clamp((wake + hull*.75) * (.25 + 1.1*n), 0., 1.);
  float steep = length(g);
  foam += smoothstep(.55,.95, steep*1.4 + n*.25 - .1) * .35 * (1.-clamp(dist/700.,0.,1.));
  col = mix(col, vec3(.90,.96,.96), clamp(foam,0.,1.)*.85);
  vec3 fogC = skyColor(normalize(vec3(-V.x, .02, -V.z)));
  float fogF = 1. - exp(-dist*.00085);
  col = mix(col, fogC, clamp(fogF,0.,1.));
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/* ---------- waves (shared by GPU and CPU heave) ---------- */
const WAVES = [
  { a: 1.05, len: 110, dir: 0.35 }, { a: 0.7, len: 70, dir: 0.0 }, { a: 0.5, len: 48, dir: 0.75 },
  { a: 0.34, len: 26, dir: 0.5 }, { a: 0.24, len: 17, dir: -0.25 }, { a: 0.14, len: 9, dir: 1.1 },
  { a: 0.08, len: 5.2, dir: 0.2 }, { a: 0.05, len: 3.1, dir: -0.7 },
].map((w) => { const k = (2 * Math.PI) / w.len; return { ...w, k, om: Math.sqrt(9.81 * k) * 0.85, dx: Math.cos(w.dir), dz: Math.sin(w.dir) }; });
const swell = (x: number, z: number, t: number, ship: number) => {
  let h = 0;
  for (let i = 0; i < 3; i++) { const w = WAVES[i]; h += w.a * Math.sin(w.k * (w.dx * (x + ship) + w.dz * z) - w.om * t); }
  return h;
};

/* ---------- ship builders ---------- */
const L = 120, B = 10, D = 7, F = 9;
const beam = (u: number) => {
  if (u < 0.1) return 0.8 + 0.2 * Math.sin((u / 0.1) * Math.PI * 0.5);
  if (u < 0.66) return 1;
  return Math.max(0.0, 1 - Math.pow((u - 0.66) / 0.34, 1.75));
};
const draft = (u: number) => D * (1 - 0.9 * Math.pow(Math.max(0, (u - 0.72) / 0.28), 1.6)) * (1 - 0.18 * Math.max(0, 1 - u / 0.1));
const rake = (u: number) => 9 * Math.pow(u, 6);
type Pt = [number, number];
const SECTION: Pt[] = [[0, -1], [0.45, -1], [0.78, -0.9], [0.93, -0.6], [0.99, -0.25], [1, -0.45 / D], [1, 0.2 / D], [1.012, 0.45 * F / D], [1.04, F / D]];
function loft(pts: Pt[], yFor: (frac: number, ypt: number, u: number) => number, stations = 40) {
  const pos: number[] = [], idx: number[] = [];
  const M = pts.length;
  for (let s = 0; s <= stations; s++) {
    const u = s / stations;
    const bx = -L / 2 + u * L;
    const bw = B * beam(u);
    const column: number[][] = [];
    for (let j = 0; j < M; j++) {
      const [frac, yp] = pts[j];
      const y = yFor(frac, yp, u);
      const topness = Math.max(0, y) / F;
      const x = bx + rake(u) * topness;
      column.push([x, y, bw * frac]);
    }
    for (let j = 0; j < M; j++) pos.push(column[j][0], column[j][1], column[j][2]);
    for (let j = M - 1; j >= 0; j--) pos.push(column[j][0], column[j][1], -column[j][2]);
  }
  const row = M * 2;
  for (let s = 0; s < stations; s++) for (let j = 0; j < row - 1; j++) {
    const a = s * row + j, b = a + 1, c = a + row, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const yMap = (u: number, yp: number) => (yp < 0 ? yp * draft(u) : yp * D);
function buildHull() {
  const g = new THREE.Group();
  const split = (from: number, to: number) => SECTION.slice(from, to + 1);
  const red = new THREE.MeshStandardMaterial({ color: "#7a2618", roughness: 0.55, metalness: 0.3, side: THREE.DoubleSide });
  const stripe = new THREE.MeshStandardMaterial({ color: "#d4dcda", roughness: 0.5, metalness: 0.2, side: THREE.DoubleSide });
  const navy = new THREE.MeshStandardMaterial({ color: "#10344a", roughness: 0.42, metalness: 0.45, side: THREE.DoubleSide });
  g.add(new THREE.Mesh(loft(split(0, 5), (_f, yp, u) => yMap(u, yp)), red));
  g.add(new THREE.Mesh(loft(split(5, 6), (_f, yp, u) => yMap(u, yp)), stripe));
  g.add(new THREE.Mesh(loft(split(6, 8), (_f, yp, u) => yMap(u, yp)), navy));
  // deck plate + transom
  const sh = new THREE.Shape();
  const N = 40;
  for (let i = 0; i <= N; i++) { const u = i / N; const x = -L / 2 + u * L + rake(u); const z = B * beam(u) * 1.04; i === 0 ? sh.moveTo(x, z) : sh.lineTo(x, z); }
  for (let i = N; i >= 0; i--) { const u = i / N; const x = -L / 2 + u * L + rake(u); sh.lineTo(x, -B * beam(u) * 1.04); }
  const deckGeo = new THREE.ShapeGeometry(sh);
  deckGeo.rotateX(Math.PI / 2);
  const deck = new THREE.Mesh(deckGeo, new THREE.MeshStandardMaterial({ color: "#46585f", roughness: 0.8, metalness: 0.1, side: THREE.DoubleSide }));
  deck.position.y = F;
  g.add(deck);
  return g;
}
function ribTexture() {
  const c = document.createElement("canvas"); c.width = 64; c.height = 64;
  const x = c.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, 64, 64);
  x.fillStyle = "rgba(0,0,0,.22)"; for (let i = 0; i < 64; i += 8) x.fillRect(i, 0, 3, 64);
  x.fillStyle = "rgba(0,0,0,.35)"; x.fillRect(0, 0, 64, 3); x.fillRect(0, 61, 64, 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function buildContainers() {
  const pal = ["#c0432b", "#1f6aa5", "#2e8b6e", "#d9b13a", "#dfe5e7", "#8a2f2a", "#3b4f6b", "#d4692f", "#5f7f3a", "#98a4aa"];
  const geo = new THREE.BoxGeometry(6, 2.5, 2.4);
  const tex = ribTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.35 });
  const spots: [number, number, number][] = [];
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let bay = 0; bay < 10; bay++) for (let st = 0; st < 5; st++) {
    if (rnd() < 0.06) continue;
    const tiers = 2 + Math.floor(rnd() * 3) + (bay % 3 === 0 ? 1 : 0);
    for (let t = 0; t < Math.min(tiers, 5); t++) spots.push([-21 + bay * 6.1, F + 0.7 + 1.25 + t * 2.5, (st - 2) * 2.5]);
  }
  const inst = new THREE.InstancedMesh(geo, mat, spots.length);
  const m = new THREE.Matrix4(); const col = new THREE.Color();
  spots.forEach((s, i) => { m.setPosition(s[0], s[1], s[2]); inst.setMatrixAt(i, m); col.set(pal[Math.floor(rnd() * pal.length)]).multiplyScalar(0.82 + rnd() * 0.3); inst.setColorAt(i, col); });
  return inst;
}
function box(w: number, h: number, d: number, color: string, x: number, y: number, z: number, o: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.2, ...o }));
  m.position.set(x, y, z); return m;
}
function hullLabel() {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 140;
  const x = c.getContext("2d")!; x.clearRect(0, 0, 1024, 140);
  x.fillStyle = "#e9f2f0"; x.font = "500 96px 'IBM Plex Mono', monospace"; x.textBaseline = "middle"; x.fillText("S H I P S Y N C", 6, 74);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export default function Ocean3D({ className = "relative h-full w-full" }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current; if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); } catch { return; }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.78;
    el.appendChild(renderer.domElement);
    Object.assign(renderer.domElement.style, { position: "absolute", inset: "0", width: "100%", height: "100%", display: "block" });

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 1, 9000);
    const sun = new THREE.Vector3(-0.5, 0.075, -1).normalize();
    const common = { uSun: { value: sun }, uTime: { value: 0 } };

    const skyMat = new THREE.ShaderMaterial({ vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, uniforms: common, side: THREE.BackSide, depthWrite: false });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), skyMat);
    scene.add(sky);
    // environment from the sky itself so metal and paint reflect it
    const pm = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), skyMat));
    const env = pm.fromScene(envScene, 0, 1, 6000); scene.environment = env.texture; envScene.clear();

    const uW = WAVES.map((w) => new THREE.Vector4(w.dx, w.dz, w.k, w.a));
    const oceanMat = new THREE.ShaderMaterial({ vertexShader: OCEAN_VERT, fragmentShader: OCEAN_FRAG, uniforms: { ...common, uShip: { value: 0 }, uW: { value: uW }, uOm: { value: WAVES.map((w) => w.om) } } });
    const ocean = new THREE.Mesh(new THREE.PlaneGeometry(5200, 5200, 420, 420).rotateX(-Math.PI / 2), oceanMat);
    scene.add(ocean);

    const ship = new THREE.Group();
    ship.add(buildHull());
    ship.add(buildContainers());
    // hatch covers
    for (let b = 0; b < 5; b++) ship.add(box(12, 0.7, 13, "#39464b", -18 + b * 12.2, F + 0.35, 0));
    // bridge tower
    const tx = -40;
    ship.add(box(11, 17, 16, "#e8eef0", tx, F + 8.5, 0, { roughness: 0.6 }));
    ship.add(box(7.4, 3, 21, "#e8eef0", tx + 0.6, F + 18.5, 0, { roughness: 0.6 }));
    ship.add(box(0.2, 1.3, 20.4, "#0a161d", tx + 4.35, F + 18.7, 0, { emissive: "#6aa8b8", emissiveIntensity: 0.45, roughness: 0.2, metalness: 0.6 }));
    for (let i = 0; i < 4; i++) ship.add(box(0.2, 0.9, 14, "#0a161d", tx + 5.55, F + 3 + i * 3.6, 0, { emissive: "#f6d27a", emissiveIntensity: 0.12, roughness: 0.2 }));
    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.9, 7, 28), new THREE.MeshStandardMaterial({ color: "#d94f2b", roughness: 0.5, metalness: 0.2 }));
    funnel.position.set(tx - 3.5, F + 23.5, 0); ship.add(funnel);
    const fband = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 1.2, 28), new THREE.MeshStandardMaterial({ color: "#e9eef0" })); fband.position.set(tx - 3.5, F + 23.6, 0); ship.add(fband);
    const ftop = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.9, 28), new THREE.MeshStandardMaterial({ color: "#10161a" })); ftop.position.set(tx - 3.5, F + 27.2, 0); ship.add(ftop);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 11, 10), new THREE.MeshStandardMaterial({ color: "#cfd8dc", metalness: 0.5, roughness: 0.4 })); mast.position.set(tx + 1, F + 25.5, 0); ship.add(mast);
    const radar = box(5, 0.35, 0.5, "#cfd8dc", tx + 1, F + 31.3, 0); ship.add(radar);
    const lamp = (c: string, z: number, y: number, x: number) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 12), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); ship.add(m); };
    lamp("#ff3b30", 10.4, F + 19.8, tx + 2); lamp("#2ee06b", -10.4, F + 19.8, tx + 2); lamp("#fff3d0", 0, F + 31.6, tx + 1);
    // forecastle + rails
    ship.add(box(9, 2.6, 14, "#46585f", 47, F + 1.3, 0));
    ship.add(box(2.2, 1.5, 2.2, "#c9a24b", 49, F + 3.4, 0, { metalness: 0.6 }));
    const mast2 = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 8, 8), new THREE.MeshStandardMaterial({ color: "#cfd8dc" })); mast2.position.set(46, F + 6.5, 0); ship.add(mast2);
    ship.add(box(98, 0.9, 0.16, "#cfd8dc", -2, F + 0.9, 10.1)); ship.add(box(98, 0.9, 0.16, "#cfd8dc", -2, F + 0.9, -10.1));
    ship.add(box(7, 1.3, 20, "#46585f", -54, F + 0.65, 0));
    // hull name on both sides
    const lab = hullLabel();
    const labMat = new THREE.MeshBasicMaterial({ map: lab, transparent: true, depthWrite: false });
    const l1 = new THREE.Mesh(new THREE.PlaneGeometry(26, 3.5), labMat); l1.position.set(8, 5.2, 10.18); ship.add(l1);
    const l2 = l1.clone(); l2.position.z = -10.18; l2.rotation.y = Math.PI; ship.add(l2);
    scene.add(ship);

    const hemi = new THREE.HemisphereLight("#9ec2d2", "#0b2a36", 0.55); scene.add(hemi);
    const dir = new THREE.DirectionalLight("#ffd0a0", 2.4); dir.position.copy(sun).multiplyScalar(600); scene.add(dir);

    // sizing
    let w = 1, h = 1;
    const resize = () => {
      w = el.clientWidth || 1; h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.setViewOffset(w, h, -w * (w > 900 ? 0.17 : 0), 0, w, h);
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize); ro.observe(el); resize();

    // pointer
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(); mouse.tx = ((e.clientX - r.left) / r.width - 0.5) * 2; mouse.ty = ((e.clientY - r.top) / r.height - 0.5) * 2; };
    if (!reduce) window.addEventListener("pointermove", move);

    // loop
    let raf = 0, visible = true, last = performance.now(), t = 0;
    const heave = { y: 0, p: 0, r: 0 };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible || document.hidden) { last = now; return; }
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      t += dt * (reduce ? 0.25 : 1);
      const shipDist = t * 7.5;
      common.uTime.value = t; oceanMat.uniforms.uShip.value = shipDist;
      // ship on the swell
      const hs = swell(-55, 0, t, shipDist), hb = swell(55, 0, t, shipDist), hp = swell(0, 10, t, shipDist), hq = swell(0, -10, t, shipDist), hm = swell(0, 0, t, shipDist);
      const ty = (hs + hb + hp + hq + hm) / 5 - 0.4, tp = Math.atan2(hb - hs, 110) * 1.1, tr = Math.atan2(hq - hp, 20) * 1.1;
      heave.y += (ty - heave.y) * Math.min(1, dt * 3); heave.p += (tp - heave.p) * Math.min(1, dt * 3); heave.r += (tr - heave.r) * Math.min(1, dt * 3);
      ship.position.y = heave.y; ship.rotation.z = heave.p; ship.rotation.x = heave.r;
      radar.rotation.y = t * 2.6;
      // camera orbit
      mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 2.2); mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 2.2);
      const th = 0.62 + mouse.x * 0.42 + Math.sin(t * 0.09) * 0.05, r = 215 - mouse.y * 12;
      camera.position.set(Math.sin(th) * r, 26 - mouse.y * 9 + Math.sin(t * 0.21) * 1.2, Math.cos(th) * r);
      camera.lookAt(6, 11, 0);
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(el);

    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); window.removeEventListener("pointermove", move);
      scene.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); const mm = m.material as THREE.Material | THREE.Material[] | undefined; if (mm) (Array.isArray(mm) ? mm : [mm]).forEach((x) => x.dispose()); });
      env.dispose(); pm.dispose(); lab.dispose(); renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
    };
  }, []);
  return <div ref={host} className={className} style={{ overflow: "hidden" }} aria-hidden="true" />;
}
