import * as T from "./assets/three.module.min.js";
const pi = Math.PI;
export function world(canvas) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-9, 9, 5, -5, 0.1, 90);
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  const ballGeo = new T.SphereGeometry(1, 32, 22),
    mats = new Map();
  function put(parent, obj, x = 0, y = 0, z = 0) {
    parent.add(obj);
    obj.position.set(x, y, z);
    return obj;
  }
  function mat(color) {
    if (typeof color === "object") return color;
    if (!mats.has(color))
      mats.set(color, new T.MeshStandardMaterial({ color, roughness: 0.79 }));
    return mats.get(color);
  }
  function group(parent, ...pos) {
    return put(parent, new T.Group(), ...pos);
  }
  function mesh(parent, geo, color, ...pos) {
    return put(parent, new T.Mesh(geo, mat(color)), ...pos);
  }
  function ball(parent, c, x, y, z, a, b = a, d = a) {
    const obj = mesh(parent, ballGeo, c, x, y, z);
    obj.scale.set(a, b, d);
    return obj;
  }
  function line(parent, c, r, points) {
    const path = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)));
    return mesh(parent, new T.TubeGeometry(path, 24, r, 10), c);
  }
  const gold = new T.MeshStandardMaterial({
    color: 0xffb941,
    metalness: 0.36,
    roughness: 0.32,
    emissive: 0x693000,
  });
  const glow = new T.MeshBasicMaterial({ color: 0xffeb9d });
  const white = 0xfff7e6,
    skin = 0xffcb9f,
    dark = 0x301927,
    red = 0xde1033;
  scene.add(new T.HemisphereLight(0xfff6f5, 0x9393eb, 1.35));
  put(scene, new T.DirectionalLight(0xffe1b1, 2), -4, 7, 4);
  put(scene, new T.DirectionalLight(0xa1bbff, 2.8), 4, 3, -4);
  const flash = put(scene, new T.PointLight(0xffbd72, 0), 0, 3, 3);
  function paint(n, draw) {
    let c = document.createElement("canvas");
    c.width = c.height = n;
    draw(c.getContext("2d"), n);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }
  const blur = paint(256, (g) => {
    const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, "#09072a");
    grad.addColorStop(0.65, "#100d39aa");
    grad.addColorStop(1, "#10103700");
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
  });
  function shadow(parent, w, h, y) {
    const obj = mesh(
      parent,
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        map: blur,
        transparent: true,
        depthWrite: false,
      }),
      0,
      y,
      0,
    );
    obj.rotation.x = -pi / 2;
    return obj;
  }
  const base = group(scene, 0, -2.22),
    tower = group(base,1.83),
    sheep = group(base);
  const contact=shadow(base,4,3,.04)
  shadow(tower,5.6,3.6,.03).material.opacity=.54
  const wood=0x80352a
  function beam(x,y,z,width,height,depth){
    mesh(tower,new T.BoxGeometry(width,height,depth),wood,x,y,z)
  }
  beam(1.62,2,-.16,.34,4.1,.44)
  beam(.68,3.93,0,2.98,.32,.5)
  line(tower,wood,.135,[[.55,3.88,-.22],[1.27,3.62,-.22],[1.62,2.63,-.22]])
  for(const y of [.38,3.88])ball(tower,gold,1.62,y,.2,.132)
  ball(tower,white,.68,4.11,0,1.56,.14,.35)
  for(let i=0;i<10;i++)ball(tower,white,-.65+i*.30,4.1,.17,.23,.09+.05*Math.sin(i),.21)
  ball(tower,white,1.65,.04,0,.77,.26,.59)
  ball(tower,white,1.16,.05,.19,.44,.19,.36)
  const bell=group(tower,0,3.84,0)
  mesh(bell,new T.TorusGeometry(.235,.066,16,50),gold,0,-.23)
  const profile=[[1.13,-2.66],[1.19,-2.61],[1.18,-2.54],[1.02,-2.41],[.91,-2.21],[.82,-1.91],[.76,-1.23],[.73,-1.01],[.64,-.8],[.44,-.61],[.18,-.54],[0,-.54]]
  const brass=new T.MeshStandardMaterial({color:0xffad32,roughness:.29,metalness:.34,emissive:0x452000,side:T.DoubleSide})
  mesh(bell,new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),96),brass)
  mesh(bell,new T.CircleGeometry(1.135,80),0x592120,0,-2.65).rotation.x=pi/2
  for(const [r,y,b] of [[1.15,-2.62,.075],[1.02,-2.4,.04],[.9,-2.18,.027],[.76,-1.14,.035],[.735,-1.01,.027],[.2,-.52,.06]]){
    mesh(bell,new T.TorusGeometry(r,b,12,100),gold,0,y).rotation.x=pi/2
  }
  for(let i=0;i<16;i++)ball(bell,glow,.94*Math.cos(i*pi/8),-2.29,.94*Math.sin(i*pi/8),.033)
  for(let i=0;i<3;i++){
    const star=group(bell,(i-1)*.47,-1.67,i===1?.8:.65)
    star.rotation.y=(i-1)*.65
    for(let j=0;j<4;j++)ball(star,glow,0,0,0,.03,i===1?.31:.14,.03).rotation.z=j*pi/4
  }
  const clapper=group(bell,0,-2.63)
  ball(clapper,wood,0,-.14,0,.054,.29,.054)
  ball(clapper,gold,0,-.36,0,.218)
  const hammer=group(sheep,.95,.64,1)
  ball(hammer,wood,.72,0,0,.92,.067,.067)
  const cap=group(hammer,1.37,0,0)
  mesh(cap,new T.CylinderGeometry(.22,.22,.61,32),0xc86431)
  for(const y of [-.24,.24])mesh(cap,new T.CylinderGeometry(.233,.233,.065,32),gold,0,y)
  const wool = group(sheep, 0, 0.96),
    head = group(sheep, 0, 1.95, 0.32);
  ball(wool, white, 0, 0, 0, 1.19, 0.93, 0.96);
  for (let i = 0; i < 16; i++) {
    const a = (i * pi) / 8;
    ball(
      wool,
      white,
      1.02 * Math.cos(a),
      0.54 * Math.sin(a),
      0.21,
      0.36,
      0.36,
      0.59,
    );
  }
  const ears = [],
    eyes = [],
    legs = [];
  for (let s of [-1, 1]) {
    const leg = group(sheep, s * 0.61, 0.54, 0.45);
    legs.push(leg);
    ball(leg, skin, 0, -0.11, 0, 0.21, 0.35, 0.2);
    ball(leg, 0x573343, 0, -0.32, 0.11, 0.23, 0.2, 0.25);
    ball(wool, white, s * 0.95, -0.15, 0.63, 0.33, 0.45, 0.31);
    ball(wool, 0x623744, s * 0.95, -0.37, 0.77, 0.22, 0.24, 0.22);
    const ear = group(head, s * 0.95, 0.27);
    ears.push(ear);
    ball(ear, skin, s * 0.34, 0, 0, 0.53, 0.245, 0.22);
    ball(ear, 0xf6918a, s * 0.4, -0.01, 0.118, 0.36, 0.15, 0.11);
  }
  ball(head, white, 0, 0.24, -0.07, 1.31, 1.08, 1);
  ball(head, skin, 0, 0.06, 0.39, 1.04, 0.915, 0.77);
  for (let i = 0; i < 13; i++) {
    const a = (i * pi) / 12;
    ball(
      head,
      white,
      1.06 * Math.cos(a),
      0.24 + 0.81 * Math.sin(a),
      0.41,
      0.33,
      0.35,
      0.39,
    );
  }
  for (let i = -2; i <= 2; i++)
    ball(
      head,
      white,
      i * 0.346,
      0.904 - 0.059 * i * i,
      0.78,
      0.34,
      0.33 + (i % 2) * 0.04,
      0.31,
    );
  for (let s of [-1, 1]) {
    const x = s * 0.446;
    const eye = group(head, x, 0.056, 1.092),
      open = group(eye);
    ball(open, dark, 0, 0, 0, 0.094, 0.146, 0.062);
    ball(open, white, -0.027, 0.056, 0.052, 0.029);
    const lid = line(eye, dark, 0.031, [
      [-0.15, 0.025, s * 0.055],
      [0, -0.05, 0.029],
      [0.15, 0.025, -s * 0.073],
    ]);
    eyes.push({ lid, open });
    ball(
      head,
      0xff9086,
      s * 0.637,
      -0.156,
      0.958,
      0.168,
      0.084,
      0.055,
    ).rotation.y = s * 0.52;
    line(head, 0x623343, 0.018, [
      [0, -0.195, 1.14],
      [s * 0.078, -0.26, 1.12],
      [s * 0.16, -0.207, 1.112],
    ]);
  }
  ball(head, 0x562831, 0, -0.151, 1.142, 0.094, 0.061, 0.042);
  const scarf = group(sheep, 0, 1.23, 0.08);
  ball(scarf, red, 0, 0, 0, 1.29, 0.34, 1.08);
  const tail = group(scarf, 0.87, 0.02, 0.64);
  ball(scarf, red, 0.93, 0, 0.62, 0.31, 0.28, 0.27);
  ball(tail, red, 0.49, 0, 0, 0.74, 0.193, 0.175);
  for (let j of [0.88, 1])
    ball(tail, 0xffb25d, j, 0, 0, 0.035, 0.16 - (j - 0.88) * 0.17, 0.143);
  ball(scarf, gold, 0, -0.2, 1.09, 0.172);
  ball(scarf, dark, 0, -0.26, 1.24, 0.039);
  const buddy = group(base, 2.5, 0, 0);
  ball(buddy, white, 0, 0.52, 0, 0.67, 0.64, 0.65);
  ball(buddy, white, 0, 1.38, 0, 0.5);
  for (let s of [-1, 1]) ball(buddy, dark, 0.18 * s, 1.43, 0.468, 0.053);
  ball(buddy, 0xff761c, -0.05, 1.305, 0.528, 0.088, 0.088, 0.25).rotation.y =
    -0.5;
  ball(buddy, red, 0, 1.04, 0, 0.5, 0.11, 0.49);
  function resize() {
    camera.right = (innerWidth / innerHeight) * 5;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(1.75, devicePixelRatio));
    renderer.setSize(innerWidth, innerHeight, false);
  }
  resize();
  addEventListener("resize", resize);
  const ray = new T.Raycaster();
  function hit(x, y) {
    ray.setFromCamera({ x: x * 2 - 1, y: 1 - 2 * y }, camera);
    return ray
      .intersectObject(sheep)
      .some((h) => h.object.visible && h.object.parent.visible);
  }
  return {
    sheep,
    head,
    tail,
    ears,
    eyes,
    legs,
    base,
    hammer, bell, tower, clapper,
    contact,
    buddy,
    flash,
    hit,
    draw(angle, yaw) {
      camera.position.set(yaw, 20 * Math.sin(angle), 20 * Math.cos(angle));
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    },
  };
}
