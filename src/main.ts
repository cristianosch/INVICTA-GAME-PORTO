import { preload } from "./world/Surfaces";
import { pier, onPier, deck } from "./world/Pier";
import { ribeira } from "./world/Ribeira";
import { address, streetYaw, residentialFront, createHome } from "./world/Home";
import { cityGuide } from "./ui/Guide";
import { landmarks } from "./world/Landmarks";
import { cathedral } from "./world/Cathedral";
import { interiors, entrance, cafeDoor, cafeMode } from "./world/Interiors";
import { radio } from "./systems/Radio";
import { douro } from "./world/Douro";
import { recovery } from "./physics/Recovery";
import { station } from "./world/Station";
import { lightVehicle } from "./physics/LightVehicle";
import { gps } from "./systems/GPS";
import { cityLights } from "./world/Lighting";
import { conversation } from "./ui/Conversation";
import { traffic } from "./systems/Traffic";
import { sound } from "./systems/Sound";
import { daylight, localTime } from "./systems/Clock";
import { promenade } from "./world/Promenade";
import { terrain } from "./world/Terrain";
import { createPlayer } from "./physics/Player";
import "./style.css";
import { mobile, touchControls } from "./ui/Mobile";
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { wrap } from "comlink";
import type { read } from "./workers/world.worker";
import { sector, streets, type MapData } from "./world/World";
import { vehicle, drive, car } from "./physics/Vehicle";
import { minimap } from "./ui/Minimap";
const $ = <E extends HTMLElement = HTMLElement>(s: string) =>
  document.querySelector<E>(s)!;
const menu = $("main"),
  hud = $("aside"),
  play = $("#play"),
  bar = $<HTMLProgressElement>("progress"),
  dialog = $<HTMLDialogElement>("dialog"),
  article = $("article"),
  map = $<HTMLCanvasElement>("aside canvas"),
  debug = $("pre");
async function start() {
  const base = import.meta.env.VITE_MAP || "/maps/porto";
  const m: MapData & { date: string } = await (
    await fetch(base + "/manifest.json")
  ).json();
  m.roads = m.roads.filter(({ p, name }) => {
    const [x, z] = p[0];
    if (x < -160 || x > 310 || z < 470 || z > 600) return true;
    return !(
      name === "Cais da Ribeira" ||
      name === "Largo Diocleciano Monteiro" ||
      (!name &&
        (x === -64.25 ||
          x === 306.88 ||
          x === -150.14 ||
          (p.at(-1)?.[0] === x && z > 520)))
    );
  });
  bar.value = 15;
  await R.init();
  const physics = new R.World({ x: 0, y: -9.81, z: 0 });
  const renderer = new T.WebGLRenderer({ antialias: !mobile });
  document.body.append(renderer.domElement);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(59, 1, 0.08, 1200);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  scene.background = new T.Color("#a7d6ee");
  scene.fog = new T.FogExp2("#ffebd4", 0.0029);
  const sun = new T.DirectionalLight("#ffdfae", 2.45);
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -50,
    right: 50,
    top: 50,
    bottom: -50,
  });
  sun.castShadow = true;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 190;
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.022;
  sun.shadow.bias = -0.00014;
  renderer.shadowMap.type = T.PCFShadowMap;
  const ambient = new T.HemisphereLight("#fffaff", "#e9b99a", 1.65);
  scene.add(sun, sun.target, ambient);
  let hour = 16,
    muted = false,
    volume = 0.55,
    audio: ReturnType<typeof sound> | undefined;
  const beam = new T.SpotLight("#ffe5ac", 0, 26, 0.55, 0.72, 1.35);
  scene.add(beam, beam.target);
  const clock = $("#clock");
  await preload(scene, renderer, bar);
  const { height, updateTrees, floorCollider, floor } = await terrain(
    base,
    m,
    scene,
    physics,
  );
  const sites = await (await fetch(base + "/terrain/landmarks.json")).json();
  landmarks(scene, height, sites.clerigos);
  const granite = cathedral(scene, height);
  sites.se = [-65.23, 315.11];
  const cathedralStart =
    new URLSearchParams(location.search).get("inicio") === "se";
  let seView = false,
    aerial = false;
  if (
    import.meta.env.DEV &&
    new URLSearchParams(location.search).has("referencias")
  ) {
    void import("./ui/References")
      .then(({ references }) =>
        references(granite, floor.material, (mode) => {
          seView = mode === 1;
          aerial = mode === 2;
        }),
      )
      .catch(console.warn);
  }
  station(scene, height);
  sites.gaia = entrance;
  sites.home = address;
  const quayStart =
    new URLSearchParams(location.search).get("inicio") === "ribeira";
  const startHome =
    new URLSearchParams(location.search).get("inicio") === "casa";
  residentialFront(scene, height);
  sites.bento = [31, 3.59];
  const lamps = promenade(scene, m, height, physics);
  map.onclick = (event) => {
    if (!map.classList.contains("large")) {
      if (mobile) map.classList.add("large");
      return;
    }

    const x = ((event.offsetX / map.clientWidth) * 380 - 190) / 0.14 - 120;
    const z = ((event.offsetY / map.clientHeight) * 380 - 190) / 0.14 + 300;
    if (mobile) map.classList.remove("large");
    if (Math.hypot(x - address[0], z - address[1]) < 62) {
      chat.pin(address, "Casa 17");
      return;
    }
    chat.pin(
      Math.hypot(x - entrance[0], z - entrance[1]) < 65 ? entrance : [x, z],
    );
  };
  const districts = await (await fetch(base + "/districts.json")).json();
  const lighting = cityLights(scene, districts.lights, height, physics);
  const navigate = gps(scene, m.roads, height);
  const chat = conversation(dialog, article, sites);
  const centre =
    new URLSearchParams(location.search).get("inicio") === "clerigos";
  const bento = new URLSearchParams(location.search).get("inicio") === "bento";
  const bridgeStart =
    new URLSearchParams(location.search).get("inicio") === "ponte";
  ribeira(scene, m, height, physics);
  const waterfront = douro(scene, m.bridge, physics);
  const rabelo = pier(scene, physics, waterfront.boats, waterfront.root);
  const onBridge = (d: number) => {
    const v = waterfront.root.localToWorld(new T.Vector3(d, 0, 0));
    return [v.x, v.z];
  };
  const approach =
    new URLSearchParams(location.search).get("inicio") === "acesso";
  const startPoints = approach
    ? [onBridge(-33), onBridge(-19)]
    : cathedralStart
      ? [
          [-87, 322],
          [-81, 322],
        ]
      : bridgeStart
        ? [onBridge(18), onBridge(32)]
        : bento
          ? [
              [7.97, 26.14],
              [10.6, 4],
            ]
          : centre
            ? [
                [-363.42, 0.43],
                [-347.3, -8.11],
              ]
            : m.spawn;
  const switchStart = $<HTMLAnchorElement>("#switchStart");
  const stationLink = $<HTMLAnchorElement>("#stationLink");
  stationLink.href = bento ? "?inicio=gaia" : "?inicio=bento";
  stationLink.textContent = bento
    ? "Começar em Gaia →"
    : "Começar em São Bento →";
  switchStart.href = centre ? "?inicio=gaia" : "?inicio=clerigos";
  switchStart.textContent = centre
    ? "Começar em Gaia →"
    : "Começar nos Clérigos →";
  const city = traffic(
    scene,
    physics,
    m,
    [
      ...(await (await fetch(base + "/traffic.json")).json()),
      ...districts.extra,
    ],
    height,
    districts.walks,
    districts.parked,
  );
  const player = createPlayer(physics, (x, z) =>
    onPier(x, z) ? deck(z) : height(x, z),
  );
  const water = streets(m, scene),
    draw = minimap(m, map, sites);
  const wake = { value: new T.Vector4(0, 0, 0, 0) };
  const riverTime = { value: 0 };
  const darkness = { value: 0 };
  water.material.onBeforeCompile = (shader) => {
    shader.uniforms.wake = wake;
    shader.uniforms.riverTime = riverTime;
    shader.uniforms.darkness = darkness;
    shader.uniforms.toSpan = {
      value: waterfront.root.matrixWorld.clone().invert(),
    };
    shader.uniforms.spanLength = {
      value: Math.hypot(
        m.bridge[1][0] - m.bridge[0][0],
        m.bridge[1][1] - m.bridge[0][1],
      ),
    };
    shader.vertexShader =
      "varying vec2 riverXZ;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nriverXZ=position.xz;",
      );
    shader.fragmentShader =
      "uniform vec4 wake; uniform mat4 toSpan; uniform float spanLength, darkness, riverTime; varying vec2 riverXZ;\n" +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
      #include <color_fragment>
      vec2 p=riverXZ;
      vec2 cell=floor(p*vec2(2.,5.));
      float noise=fract(sin(dot(cell,vec2(41.37,17.92)))*4321.);
      p+=.32*sin(p.yx*2.7+riverTime)+noise*.45;
      float wave=sin(p.y*3.1+p.x*.72+riverTime*1.35+sin(p.x*.9-riverTime));
      float ripple=sin(p.y*5.7-p.x*.44-riverTime*1.8);
      float glitter=smoothstep(1.63,1.98,wave+ripple);
      float fade=1.-smoothstep(.2,1.6,length(fwidth(p)));
      diffuseColor.rgb*=1.+.08*wave*fade;
      diffuseColor.rgb+=vec3(.19,.21,.23)*glitter*fade*noise;
      diffuseColor.rgb*=.78+.38*noise;
      if(wake.w>0.1){
        vec2 axis=vec2(sin(wake.z),cos(wake.z));
        vec2 delta=p-wake.xy;
        float ds=dot(delta,axis);
        float lateral=abs(dot(delta,vec2(axis.y,-axis.x)));
        float froth=1.-smoothstep(.15,1.3,abs(lateral-1.6-.23*ds));
        froth+=1.-smoothstep(.4,2.4,lateral+abs(ds-11.)*.23);
        froth*=smoothstep(0.,6.,ds)*(1.-smoothstep(10.,28.,ds));
        diffuseColor.rgb+=vec3(.44,.62,.65)*froth*noise*min(1.,wake.w*.16);
      }
      // Projeção da silhueta iluminada no plano do rio.
      vec3 eye=(toSpan*vec4(cameraPosition,1.)).xyz;
      vec3 water=(toSpan*vec4(p.x,-.94,p.y,1.)).xyz;
      float k=eye.z/(eye.z-water.z+.00001);
      float x=mix(eye.x,water.x,k);
      float h=(eye.y+4.)*(k-1.)-4.+(noise-.5)*8.+wave*1.6;
      float arc=42.-39.*pow(abs(x*2./spanLength-1.),2.);
      float stripe=1.-smoothstep(.4,3.8,min(abs(h-47.),abs(h-1.)));
      if(x>0.&&x<spanLength)stripe=max(stripe,1.-smoothstep(.5,4.,abs(h-arc)));
      float reflection=step(1.,k)*step(-90.,x)*step(x,spanLength+90.)*stripe*noise;

    `,
        )
        .replace(
          "#include <emissivemap_fragment>",
          "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(.89,.71,.46)*reflection*(.08+.8*darkness);",
        );
  };
  scene.add(player.root);
  function makeVehicle(name: string, index: number, paint?: string) {
    const width = [0.95, 0.95, 0.39, 0.71][index],
      length = [2.14, 2.14, 1.06, 1.35][index];
    const model =
        index < 2
          ? car(paint ?? (index ? "#1578c4" : undefined))
          : lightVehicle(index === 3),
      body = vehicle(physics);
    physics.createCollider(
      R.ColliderDesc.cuboid(width, 0.62, length).setFriction(0),
      body,
    );
    scene.add(model);
    const shade = new T.Mesh(
      new T.PlaneGeometry(width * 2.35, length * 2.2),
      new T.MeshBasicMaterial({
        color: 0x171314,
        transparent: true,
        opacity: 0.25,
      }),
    );
    shade.rotation.x = -Math.PI / 2;
    model.add(shade);
    shade.position.y = -0.566;
    return { model, body, yaw: 0, name, width, length, index };
  }
  type Driveable = ReturnType<typeof makeVehicle> & {
    service?: string;
    siren?: boolean;
    occupied?: boolean;
  };
  const cars: Driveable[] = [
    "Coupé laranja",
    "Coupé azul",
    "Mota",
    "Tuk-tuk",
  ].map((name, index) => makeVehicle(name, index));
  const owned = [
    makeVehicle("O meu coupé", 0, "#258874"),
    makeVehicle("A minha mota", 2),
  ];
  const workshop = [...cars, ...owned];
  const inside = interiors(
    scene,
    height,
    player.root,
    workshop.map((c) => c.model),
  );
  const housePanel = document.createElement("div");
  housePanel.id = "housePanel";
  housePanel.hidden = true;
  document.body.append(housePanel);
  const homeAudio = new Audio();
  const house = createHome(
    player.root,
    owned.map((c) => c.model),
    housePanel,
    inside.changeCoat,
    launch,
    (name) => {
      if (muted || !volume) return;
      homeAudio.src = "/efeitos/" + name + ".wav";
      homeAudio.muted = false;
      homeAudio.volume = volume;
      void homeAudio.play().catch(() => {
        /* Keep the action available without audio. */
      });
    },
  );
  function nearHome() {
    const p = (active?.body ?? player.body).translation();
    return Math.hypot(p.x - address[0], p.z - address[1]) < (active ? 10 : 5.5);
  }
  function storeVehicle(c: (typeof cars)[number]) {
    const i = cars.indexOf(c);
    if (i >= 4) cars.splice(i, 1);
    c.model.visible = false;
    c.body.setEnabled(false);
  }
  function leaveHouse() {
    homeAudio.pause();
    housePanel.hidden = true;
    hud.hidden = false;
    keys.clear();
  }
  function launch(index: number) {
    const c = owned[index];
    if (cars.includes(c)) return false;
    const angle = streetYaw;
    const rot = { x: 0, y: Math.sin(angle / 2), z: 0, w: Math.cos(angle / 2) };
    for (const offset of [0, 5, -5, 9, -9]) {
      const x = -232 - offset * Math.sin(angle),
        z = 928.21 - offset * Math.cos(angle);
      const pos = { x, y: height(x, z) + 0.72, z };
      if (
        physics.intersectionWithShape(
          pos,
          rot,
          new R.Cuboid(c.width + 0.12, 0.6, c.length + 0.25),
          undefined,
          undefined,
          floorCollider,
          player.body,
        )
      )
        continue;
      player.body.setEnabled(false);
      c.body.setEnabled(true);
      c.body.setBodyType(R.RigidBodyType.Dynamic, true);
      c.body.setTranslation(pos, true);
      c.body.setRotation(rot, true);
      c.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      c.model.visible = true;
      cars.push(c);
      active = c;
      yaw = c.yaw = angle;
      orbit = stuck = 0;
      camera.position.set(
        x + Math.sin(angle) * 6,
        pos.y + 3,
        z + Math.cos(angle) * 6,
      );
      return true;
    }
    return false;
  }
  function enterHouse() {
    if (active) {
      if (!owned.includes(active)) return;
      storeVehicle(active);
      active = undefined;
      player.body.setTranslation(
        { x: address[0], y: height(...address) + 0.92, z: address[1] },
        true,
      );
      player.body.setEnabled(true);
    }
    player.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    keys.clear();
    jump = false;
    panorama = aerial = seView = false;
    punchTime = 0;
    doorTime = 0;
    if (door) door.rotation.y = 0;
    map.classList.remove("large");
    hud.hidden = true;
    housePanel.hidden = false;
    fm.sync(false, 0);
    audio?.update(0, false, 0, 0);
    house.enter(owned.map((c) => !cars.includes(c)));
  }
  const venue = document.createElement("div");
  venue.id = "venue";
  venue.hidden = true;
  hud.append(venue);
  function atCafe() {
    const p = player.body.translation();
    return !active && Math.hypot(p.x - cafeDoor[0], p.z - cafeDoor[1]) < 6;
  }
  function atVenue() {
    if (atCafe()) return true;
    const p = (active?.body ?? player.body).translation();
    return (
      (!active || workshop.includes(active)) &&
      Math.hypot(p.x - entrance[0], p.z - entrance[1]) <= 16
    );
  }
  let active: (typeof cars)[number] | undefined,
    jump = false;
  let blockedUntil = 0;
  let door: T.Object3D | undefined,
    doorTime = 0,
    side = 1;
  const hint = $("#hint"),
    status = $("#status");
  function nearby() {
    const p = player.body.translation();
    if (!player.grounded()) return;
    let limit = 3.15,
      best: typeof active;
    for (const c of cars) {
      const q = c.body.translation(),
        d = Math.hypot(q.x - p.x, q.z - p.z);
      if (Math.abs(q.y - p.y) < 1.6 && d < limit) {
        best = c;
        limit = d;
      }
    }
    const street = city.nearest(p, limit);
    if (street) return street;
    if (best) {
      const selected = best;
      return { name: selected.name, occupied: false, take: () => selected };
    }
  }
  function interact() {
    if (doorTime > 0 || down > 0) return;
    const target = active ? undefined : nearby();
    const c = active ?? target?.take();
    if (!c) return;
    if (!cars.includes(c)) {
      cars.push(c);
      if (target?.occupied) {
        notice = "O condutor saiu do veículo";
        $("#social").textContent = notice;
        driverNotice = 1.8;
        noticeUntil = performance.now() + 1800;
      }
    }
    const { body, model } = c;
    if (active) {
      if (Math.hypot(body.linvel().x, body.linvel().z) > 0.6) return;
      const exit = rescue.exit(active);
      if (!exit) {
        blockedUntil = performance.now() + 1500;
        return;
      }
      side = exit.sign;
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      body.setBodyType(R.RigidBodyType.Fixed, true);
      player.body.setTranslation(exit.pos, true);
      player.body.setEnabled(true);
      player.root.rotation.y = yaw;
      blockedUntil = 0;
      active.siren = false;
      if ("occupied" in active) active.occupied = false;
      active = undefined;
    } else {
      const p = player.body.translation();
      side = Math.sign(model.worldToLocal(new T.Vector3(p.x, p.y, p.z)).x) || 1;
      player.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      player.body.setEnabled(false);
      punchTime = 0;
      active = c;
      if ("occupied" in c) c.occupied = true;
      body.setBodyType(R.RigidBodyType.Dynamic, true);
      yaw = c.yaw;
    }
    fm.sync(!!active || rabelo.aboard, muted ? 0 : volume);
    door = model.getObjectByName("door" + side);
    doorTime = door ? 0.65 : 0;
    orbit = 0;
    jump = false;
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(900, 32, 16),
    new T.ShaderMaterial({
      uniforms: { day: { value: 1 }, solar: { value: new T.Vector3() } },
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        "varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `uniform float day;uniform vec3 solar;varying vec3 dir;
float hash(vec2 p){return fract(sin(dot(p,vec2(89.3,247.1)))*43758.54);}
float noise(vec2 p){
vec2 v=floor(p),f=fract(p); f=f*f*(3.-2.*f);
return mix(mix(hash(v),hash(v+vec2(1,0)),f.x),mix(hash(v+vec2(0,1)),hash(v+1.),f.x),f.y);
}
void main(){
vec3 n=normalize(dir);
float t=pow(clamp(n.y*1.65,0.,1.),.6);
vec3 c=mix(vec3(.86,.85,.77),vec3(.055,.24,.52),t);
vec2 uv=2.2*n.xz/max(.06,n.y);
float cloud=.54*noise(uv)+.26*noise(uv*2.3)+.14*noise(uv*5.)+.06*noise(uv*12.);
c=mix(c,vec3(1.,.955,.87),smoothstep(.48,.79,cloud)*smoothstep(.02,.23,n.y)*.86);
float sun=max(dot(n,solar),0.);
vec3 night=mix(vec3(.045,.065,.13),vec3(.002,.006,.026),t);
gl_FragColor=vec4(mix(night,c+vec3(1.,.65,.34)*(pow(sun,60.)*.55+smoothstep(.9991,.9993,sun)*2.),day),1.);
#include <colorspace_fragment>
}`,
    }),
  );
  scene.add(sky);
  const riverPath = new Path2D();
  for (const poly of m.water)
    for (const ring of poly) {
      riverPath.moveTo(...ring[0]);
      for (const pt of ring) riverPath.lineTo(...pt);
    }
  const probe = document.createElement("canvas").getContext("2d")!;
  const bridge = new T.Line3(
    new T.Vector3(m.bridge[0][0], 0, m.bridge[0][1]),
    new T.Vector3(m.bridge[1][0], 0, m.bridge[1][1]),
  );
  const point = new T.Vector3(),
    nearest = new T.Vector3();
  const rescue = recovery(physics, floorCollider, height, (x, z) => {
    if (x < -1160 || x > 905 || z < -695 || z > 1270) return false;
    const key = Math.floor(x / m.size) + "_" + Math.floor(z / m.size);
    if (m.keys.includes(key) && !loaded.has(key)) return false;
    point.set(x, 0, z);
    return (
      !probe.isPointInPath(riverPath, x, z, "evenodd") ||
      bridge.closestPointToPoint(point, true, nearest).distanceTo(point) < 4
    );
  });
  const reader = wrap<typeof read>(
    new Worker(new URL("./workers/world.worker.ts", import.meta.url), {
      type: "module",
    }),
  );
  const loaded = new Map<string, ReturnType<typeof sector>>();
  const tourCamera = camera.clone();
  const guide = cityGuide(dialog, article, (point, name) => {
    chat.pin(point, name);
    map.classList.remove("large");
  });
  function openGuide() {
    if (!started || !menu.hidden || inside.open || fm.wheel.open || dialog.open)
      return;
    keys.clear();
    jump = false;
    seView = aerial = panorama = false;
    guide.open();
  }
  $("#cityGuide").onclick = openGuide;
  const qualityKey = mobile ? "invicta.mobileQuality" : "invicta.quality";
  let scale = 1;
  let cell = "",
    quality = ["0", "1", "2", "3"].includes(
      localStorage.getItem(qualityKey) ?? "",
    )
      ? Number(localStorage.getItem(qualityKey))
      : mobile
        ? 1
        : 2;
  async function stream(x: number, z: number) {
    const a = Math.floor(x / m.size),
      b = Math.floor(z / m.size),
      tour = guide.current(),
      id = a + "_" + b + ":" + quality + (tour?.photo ?? "");
    if (cell === id) return;
    cell = id;
    const keys = m.keys.filter((k) => {
      const [i, j] = k.split("_").map(Number);
      return (
        Math.max(Math.abs(a - i), Math.abs(b - j)) <= (quality === 3 ? 2 : 1) ||
        (!!tour &&
          Math.abs((i + 0.5) * m.size - tour.target[0]) < m.size * 0.88 &&
          Math.abs((j + 0.5) * m.size - tour.target[2]) < m.size * 0.88)
      );
    });
    if (mobile)
      keys.sort((k, l) => {
        const distance = (key: string) => {
          const [i, j] = key.split("_").map(Number);
          return Math.hypot(a - i, b - j);
        };
        return distance(k) - distance(l);
      });
    for (const [k, v] of loaded)
      if (!keys.includes(k)) {
        v.dispose();
        loaded.delete(k);
      }
    for (const k of keys)
      if (!loaded.has(k)) {
        const data = await reader(
          base + "/chunks/" + k + ".json?v=clear5-" + m.date,
        );
        if (cell !== id) return;
        const part = sector(data, physics, height);
        scene.add(part.group);
        loaded.set(k, part);
        bar.value = 40 + (55 * loaded.size) / keys.length;
        await new Promise(requestAnimationFrame);
      }
  }
  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, [0.75, 1, 1.5, 2][quality]) * scale,
    );
    renderer.setSize(innerWidth, innerHeight);
    renderer.shadowMap.enabled = quality >= 2;
    scene.fog = new T.FogExp2(
      "#d7d3c7",
      [0.005, 0.003, 0.0027, 0.002][quality],
    );
  }
  resize();
  window.onresize = resize;
  let yaw = 0,
    orbit = 0,
    dist = 6,
    mode = 0,
    started = false;
  const keys = new Set<string>();
  let person: number | undefined,
    notice = "",
    noticeUntil = 0;
  let hand = 1,
    down = 0,
    recoil = 0,
    nextCrash = 0,
    nextVoice = 0;
  const voice = new Audio();
  function complain(crash: boolean, now: number) {
    if (now < nextVoice || dialog.open) return;
    nextVoice = now + 3800;
    const lines = crash
      ? ["Ai! Olha o meu carro!", "Ó pá! Vê por onde andas!"]
      : ["Sai da frente!", "Vamos lá! Estás a empatar o trânsito!"];
    const i = Math.floor(Math.random() * 2);
    notice = lines[i];
    noticeUntil = now + 1900;
    if (muted || !volume) return;
    voice.src = "/falas/rua-" + (i + (crash ? 2 : 0)) + ".mp3";
    voice.volume = volume;
    void voice.play().catch(() => {
      /* A legenda permanece disponível. */
    });
  }
  let driverNotice = 0,
    queuedPunch = false;
  let punchTime = 0,
    stuck = 0;
  let sitting: ReturnType<typeof city.seat>;
  const standPoint = new T.Vector3();
  function stand() {
    if (!sitting) return;
    const dir = Math.atan2(
      standPoint.x - sitting.pos.x,
      standPoint.z - sitting.pos.z,
    );
    const capsule = player.body.collider(0).shape;
    for (let i = -1; i < 16; i++) {
      const a = dir + (i * Math.PI) / 8;
      const x = i < 0 ? standPoint.x : sitting.pos.x + 1.2 * Math.sin(a);
      const z = i < 0 ? standPoint.z : sitting.pos.z + 1.2 * Math.cos(a);
      const pos = { x, y: height(x, z) + 0.92, z };
      if (
        physics.intersectionWithShape(
          pos,
          { x: 0, y: 0, z: 0, w: 1 },
          capsule,
          undefined,
          undefined,
          floorCollider,
          player.body,
        )
      )
        continue;
      player.body.setTranslation(pos, true);
      player.body.setEnabled(true);
      player.root.rotation.y = yaw;
      keys.clear();
      sitting = undefined;
      orbit = 0;
      return;
    }
    notice = "Sem espaço para levantar · Tenta novamente";
    noticeUntil = performance.now() + 1600;
  }
  function reset() {
    down = 0;
    driverNotice = 0;
    noticeUntil = 0;
    voice.pause();
    recoil = nextCrash = nextVoice = 0;
    rabelo.reset();
    sitting = undefined;
    stuck = 0;
    const [[a, b], [x, z]] = startPoints;
    yaw = Math.atan2(a - x, b - z);
    orbit = 0;
    blockedUntil = 0;
    active = undefined;
    jump = false;
    if (door) door.rotation.y = 0;
    doorTime = 0;
    punchTime = 0;
    city.reset();
    owned.forEach(storeVehicle);
    cars.splice(4);
    cars.forEach((c, i) => {
      const pos = new T.Vector3(
        x -
          (approach ? [0, -7, -13, -18] : [0, 14, 5, 9])[i] * Math.sin(yaw) +
          (i >= 2 ? 2.1 : 0) * Math.cos(yaw),
        0.62,
        z -
          (approach ? [0, -7, -13, -18] : [0, 14, 5, 9])[i] * Math.cos(yaw) -
          (i >= 2 ? 2.1 : 0) * Math.sin(yaw),
      );
      c.yaw = yaw;
      pos.y += height(pos.x, pos.z);
      c.model.position.copy(pos);
      c.model.rotation.y = yaw;
      c.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      c.body.setBodyType(R.RigidBodyType.Fixed, true);
      c.body.setTranslation(pos, true);
      c.body.setRotation(c.model.quaternion, true);
    });
    player.body.setEnabled(true);
    player.body.setTranslation(
      {
        x: x - 2 * Math.cos(yaw),
        y: height(x - 2 * Math.cos(yaw), z + 2 * Math.sin(yaw)) + 0.92,
        z: z + 2 * Math.sin(yaw),
      },
      true,
    );
    player.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    player.root.rotation.y = yaw;
    if (quayStart || location.search.includes("inicio=pontao")) {
      player.body.setTranslation(
        { x: 48, y: height(48, 537.3) + 0.92, z: 537.3 },
        true,
      );
      yaw = player.root.rotation.y = location.search.includes("inicio=pontao")
        ? Math.PI
        : 1.77;
    }
    if (startHome) {
      player.body.setTranslation(
        { x: address[0], y: height(...address) + 0.92, z: address[1] },
        true,
      );
      yaw = player.root.rotation.y = 0.307;
    }
    camera.position.set(x - 6, height(x, z) + 3, z + 2);
  }
  reset();
  bar.value = 40;
  await stream(player.body.translation().x, player.body.translation().z);
  physics.step();
  function pause(on: boolean) {
    $("#homeLink").hidden = true;
    $("#seLink").hidden =
      $("#bridgeLink").hidden =
      stationLink.hidden =
      switchStart.hidden =
        true;
    menu.hidden = !on;
    hud.hidden = on;
    keys.clear();
    jump = false;
    play.innerHTML = "Continuar <b>→</b>";
    $("h1").textContent = "PAUSA";
  }
  play.onclick = () => {
    if (mobile && innerWidth > innerHeight && !document.fullscreenElement)
      void document.documentElement.requestFullscreen?.().catch(() => {});
    if (!audio && window.AudioContext) audio = sound();
    void audio?.resume();
    started = true;
    pause(false);
  };
  $("#help").onclick = () => {
    article.innerHTML =
      "<h2>Controlos</h2>T · Sentar na esplanada ou levantar<br>E · Conversar a pé ou com o carro parado<br>H · Buzinar · L · Sirene e pirilampos (GNR e ambulância) · X · Remover destino<br>WASD / setas · Caminhar<br>Shift · Correr · Espaço · Saltar<br>F · Entrar ou retirar o condutor · Parar para sair<br>Clique esquerdo ou direito · Soco a pé<br>W S / ↑ ↓ · Acelerar e travar / recuar<br>A D / ← → · Virar<br>Espaço · Travão de mão<br>P · Vista da Sé / voltar<br>B · Vista da ponte / voltar<br>C · Mudar câmara<br>Arrastar / roda · Rodar / aproximar<br>U · Desatolar nas proximidades<br>R · Repor na partida<br>I · Guia da cidade<br>M · Mapa · Clicar para traçar rota<br>N · Alternar dia e noite<br>G · Loja a pé ou oficina de coupés em Gaia<br>K · GPS para casa · G · Entrar ou guardar veículo próprio<br>J · Traçar rota para a loja e oficina<br>Q · Rádio do veículo · Setas e Enter para escolher<br>V · Ligar ou desligar som<br>F3 · Diagnóstico<br>Esc · Pausa";
    if (mobile)
      article.innerHTML =
        "<h2>Controlos táteis</h2>Arrasta o círculo esquerdo para andar e leva-o ao limite para correr. Arrasta o cenário para rodar a câmara e aproxima dois dedos para afastar a vista.<p>Toca no minimapa e escolhe o destino. Para conduzir, desliza o círculo para cima para acelerar ou para baixo para travar. Mantém para baixo para fazer marcha-atrás. Usa as diagonais para virar em movimento. Os pedais são opcionais. Mão ativa o travão de mão.</p><p>Aceder abre os estabelecimentos. Usa o botão Usar em casa e as setas nas lojas.</p>";
    dialog.showModal();
  };
  $("#options").onclick = () => {
    article.innerHTML =
      "<h2>Definições</h2>Qualidade gráfica &nbsp; <select><option>Baixa</option><option>Média</option><option>Alta</option><option>Ultra</option></select><br><label>Volume <input type=range id=volume min=0 max=100></label>";
    const slider = $<HTMLInputElement>("#volume");
    slider.value = String(Math.round(volume * 100));
    slider.oninput = () => {
      volume = Number(slider.value) / 100;
      muted = false;
    };
    const s = $<HTMLSelectElement>("select");
    s.selectedIndex = quality;
    s.onchange = () => {
      quality = s.selectedIndex;
      localStorage.setItem(qualityKey, String(quality));
      resize();
    };
    dialog.showModal();
  };
  $("#close").onclick = () => dialog.close();

  const fm = radio();
  let panorama = false;
  function unstick() {
    if (!active) return;
    stuck = 0;
    const spot = rescue.find(active, m.roads);
    if (spot) {
      keys.clear();
      yaw = active.yaw = spot.yaw;
      orbit = blockedUntil = stuck = 0;
      active.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      active.body.setTranslation(spot.pos, true);
      active.body.setRotation(
        { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) },
        true,
      );
      camera.position
        .copy(spot.pos)
        .add(new T.Vector3(Math.sin(yaw) * 6, 3, Math.cos(yaw) * 6));
      notice = "Veículo desatolado";
    } else notice = "Sem espaço livre · Tente novamente com U";
    noticeUntil = performance.now() + 2600;
  }

  window.onkeydown = (e) => {
    if (!housePanel.hidden) {
      keys.add(e.code);
      if (!e.repeat && e.code === "KeyV") {
        muted = !muted;
        homeAudio.muted = muted;
      }
      if (!e.repeat && house.key(e.code)) leaveHouse();
      return;
    }
    if (inside.open) {
      keys.add(e.code);
      if (!e.repeat) inside.key(e.code);
      if (!inside.open) {
        keys.clear();
        hud.hidden = false;
      }
      return;
    }
    if (dialog.open || fm.wheel.open || !started) return;
    if (e.code === "Escape" && !e.repeat) pause(menu.hidden);
    if (!menu.hidden) return;
    keys.add(e.code);
    if (e.code === "F3") e.preventDefault();
    if (e.repeat) return;
    if (
      e.code === "KeyF" &&
      !active &&
      !sitting &&
      rabelo.interact(player.body)
    ) {
      orbit = 0;
      yaw = rabelo.aboard ? rabelo.heading : 0;
      return;
    }
    if (rabelo.aboard) {
      if (e.code === "Space" && !rabelo.leap()) {
        notice = "Aproxima os barcos e abranda para saltar";
        noticeUntil = performance.now() + 2200;
      }
      if (e.code === "KeyG") rabelo.toggle();
      if (e.code === "KeyU") rabelo.returnHome();
      if (["KeyT", "KeyG", "KeyU", "Space", "KeyE"].includes(e.code)) return;
    }
    if (e.code === "KeyT" && !active && !map.classList.contains("large")) {
      if (sitting) stand();
      else if (player.grounded()) {
        sitting = city.seat(player.body.translation());
        if (sitting) {
          keys.clear();
          jump = false;
          punchTime = 0;
          player.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
          const p = player.body.translation();
          standPoint.set(p.x, p.y, p.z);
          player.body.setEnabled(false);
          player.body.setTranslation(
            { x: sitting.pos.x, y: sitting.pos.y + 0.9, z: sitting.pos.z },
            true,
          );
          orbit = sitting.yaw - yaw + 0.85;
        }
      }
      if (!sitting) orbit = 0;
      return;
    }
    if (sitting && ["KeyF", "KeyG", "Space"].includes(e.code)) return;
    if (e.code === "F3") debug.hidden = !debug.hidden;
    seView = e.code === "KeyP" ? !seView : e.code === "KeyN" && seView;
    aerial = false;
    if (e.code === "KeyB") panorama = !panorama;
    else if (e.code !== "KeyN") panorama = false;
    if (e.code === "KeyN") hour = daylight(hour) > 0.5 ? 22 : 10;
    if (e.code === "KeyQ" && (active || rabelo.aboard)) {
      keys.clear();
      fm.toggle();
    }
    if (e.code === "KeyI") openGuide();
    if (e.code === "KeyK") {
      chat.pin(address, "Casa 17");
      map.classList.remove("large");
    }
    if (e.code === "KeyG" && nearHome()) {
      const v = (active?.body ?? player.body).linvel();
      if (Math.hypot(v.x, v.z) < 0.6) enterHouse();
      return;
    }
    if (e.code === "KeyJ") {
      chat.pin(entrance);
      map.classList.remove("large");
    }
    if (e.code === "KeyG" && atVenue()) {
      const v = (active?.body ?? player.body).linvel();
      if (Math.hypot(v.x, v.z) < 0.6) {
        keys.clear();
        jump = false;
        panorama = false;
        map.classList.remove("large");
        hud.hidden = true;
        inside.enter(
          active ? workshop.indexOf(active) + 1 : atCafe() ? cafeMode : 0,
        );
        fm.sync(false, 0);
        audio?.update(0, false, 0, 0);
      }
    }
    if (e.code === "KeyV") muted = !muted;
    if (e.code === "KeyX") chat.clear();
    if (e.code === "KeyE" && person !== undefined) {
      keys.clear();
      jump = false;
      city.wave(person);
      chat.open(person, !!active, hour, muted ? 0 : volume);
    }
    if (
      e.code === "KeyL" &&
      active?.service &&
      !map.classList.contains("large")
    )
      active.siren = !active.siren;
    if (e.code === "KeyH" && active) {
      audio?.horn();
      const count = city.honk();
      notice = count ? "Acenaram-lhe de volta!" : "Buzina";
      noticeUntil = performance.now() + 1600;
    }
    if (e.code === "KeyF") interact();
    if (e.code === "Space" && !active) jump = true;
    if (e.code === "KeyU") unstick();
    if (e.code === "KeyR") reset();
    if (e.code === "KeyM") map.classList.toggle("large");
    if (e.code === "KeyC") {
      mode = (mode + 1) % 3;
      orbit = 0;
    }
  };
  window.onkeyup = (e) => keys.delete(e.code);
  window.onblur = () => {
    keys.clear();
    jump = false;
  };

  renderer.domElement.oncontextmenu = (e) => e.preventDefault();
  let dragStart: [number, number] | undefined;
  renderer.domElement.onpointerdown = (e) => {
    if (mobile && e.pointerType !== "mouse") return;
    if (e.button === 0) dragStart = [e.clientX, e.clientY];
    if (e.button === 2) startPunch();
  };
  renderer.domElement.onpointerup = (e) => {
    if (mobile && e.pointerType !== "mouse") return;
    if (
      e.button === 0 &&
      dragStart &&
      Math.hypot(e.clientX - dragStart[0], e.clientY - dragStart[1]) < 6
    )
      startPunch();
    dragStart = undefined;
  };
  function startPunch() {
    if (rabelo.aboard) return;
    if (
      active ||
      !started ||
      !menu.hidden ||
      !housePanel.hidden ||
      inside.open ||
      dialog.open ||
      fm.wheel.open ||
      map.classList.contains("large") ||
      sitting ||
      !player.grounded()
    )
      return;
    if (down > 0) return;
    if (punchTime > 0) {
      queuedPunch = true;
      return;
    }
    queuedPunch = false;
    hand = -hand;
    punchTime = 0.5;
  }
  window.onmousemove = (e) => {
    if (
      e.buttons & 1 &&
      !dialog.open &&
      menu.hidden &&
      !map.classList.contains("large")
    )
      orbit -= e.movementX * 0.006;
  };
  window.onwheel = (e) => {
    if (dialog.open) return;
    dist = T.MathUtils.clamp(dist + e.deltaY * 0.01, 4, 15);
  };
  const pressed = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
  const touch = mobile
    ? touchControls(renderer.domElement, startPunch, (angle, zoom) => {
        orbit += angle;
        dist = T.MathUtils.clamp(dist + zoom, 4, 15);
      })
    : undefined;
  if (mobile) {
    $("#cityGuide").textContent = "Guia";
    const cancel = fm.wheel.querySelector("span")!;
    cancel.textContent = "Fechar";
    cancel.onclick = () => fm.wheel.close();
    document.addEventListener("visibilitychange", () => {
      if (
        document.hidden &&
        started &&
        menu.hidden &&
        housePanel.hidden &&
        !inside.open &&
        !dialog.open &&
        !fm.wheel.open
      )
        pause(true);
    });
  }
  let boomLength = 4;
  let last = performance.now(),
    acc = 0,
    frames = 0,
    time = last;
  function frame(now: number) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    touch?.({
      mode:
        !menu.hidden || dialog.open || fm.wheel.open
          ? "off"
          : !housePanel.hidden
            ? "home"
            : inside.open
              ? "shop"
              : map.classList.contains("large")
                ? "map"
                : active
                  ? "car"
                  : rabelo.aboard
                    ? "boat"
                    : "foot",
      talk: person !== undefined,
      venue:
        !venue.hidden && venue.textContent?.startsWith("G ·")
          ? nearHome()
            ? active
              ? "Guardar"
              : "Casa"
            : active
              ? "Oficina"
              : atCafe()
                ? "Café"
                : "Loja"
          : "",
      enter: hint.textContent?.includes("Embarcar")
        ? "Barco"
        : hint.textContent?.startsWith("F ·")
          ? "Entrar"
          : "",
      houseAction: housePanel.dataset.action ?? "",
      service: !!active?.service,
      siren: !!active?.siren,
      seat: !!sitting || (!active && !!city.seat(player.body.translation())),
      seated: !!sitting,
    });
    if (!housePanel.hidden) {
      house.draw(renderer, dt, keys);
      requestAnimationFrame(frame);
      return;
    }
    if (inside.open) {
      inside.draw(renderer, dt, keys);
      requestAnimationFrame(frame);
      return;
    }

    if (menu.hidden && !dialog.open && !fm.wheel.open) {
      acc += dt;
      while (acc >= 1 / 60) {
        driverNotice = Math.max(0, driverNotice - 1 / 60);
        if (doorTime > 0 && door) {
          doorTime = Math.max(0, doorTime - 1 / 60);
          door.rotation.y = side * Math.sin((doorTime * Math.PI) / 0.65);
        }
        rabelo.step(
          player.body,
          pressed("KeyW", "ArrowUp") - pressed("KeyS", "ArrowDown"),
          pressed("KeyA", "ArrowLeft") - pressed("KeyD", "ArrowRight"),
          (x, z) => probe.isPointInPath(riverPath, x, z, "evenodd"),
        );
        if (rabelo.aboard) {
          yaw = rabelo.heading;
        } else if (!active) {
          down = Math.max(0, down - 1 / 60);
          if (punchTime > 0) {
            punchTime = Math.max(0, punchTime - 1 / 60);
            if (!punchTime && queuedPunch) startPunch();
            if (punchTime <= 0.34 && punchTime + 1 / 60 > 0.34) {
              const landed = city.punch(
                player.body.translation(),
                player.root.rotation.y,
              );
              if (landed) audio?.thump(0.85);
              notice = landed
                ? "Soco · Acertaste"
                : "Soco no ar · Aproxima-te e vira-te para a pessoa";
              noticeUntil = now + 800;
            }
          }
          if (!sitting && !down)
            player.step(
              pressed("KeyW", "ArrowUp") - pressed("KeyS", "ArrowDown"),
              pressed("KeyA", "ArrowLeft") - pressed("KeyD", "ArrowRight"),
              yaw + orbit,
              !!pressed("ShiftLeft", "ShiftRight"),
              jump,
            );
          jump = false;
        } else
          active.yaw = yaw = drive(
            active.body,
            yaw,
            pressed("KeyW", "ArrowUp") - pressed("KeyS", "ArrowDown"),
            pressed("KeyA", "ArrowLeft") - pressed("KeyD", "ArrowRight"),
            keys.has("Space"),
            active.index,
            (angle) => rescue.canTurn(active!, angle),
          );
        hour = (hour + 1 / 1800) % 24;
        city.step(
          1 / 60,
          [
            ...cars.map((c) => c.body.translation()),
            ...(active ? [] : [player.body.translation()]),
          ],
          active?.body ?? (rabelo.aboard ? undefined : player.body),
        );
        if (city.complaint) complain(false, now);
        const before = active?.body.linvel();
        if (active && before) city.damage(active.body, before);
        const incoming = active?.body.linvel();
        physics.step();
        if (active && incoming && now > nextCrash) {
          const impact = city.crash(active.body, incoming);
          if (impact) {
            recoil = impact.strength;
            nextCrash = now + 340;
            audio?.thump(impact.strength, true);
            if (impact.vehicle) complain(true, now);
            if (active.index === 2 && impact.fall) {
              active.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
              interact();
              if (!active) {
                down = 1.75;
                notice = "Queda da mota";
                noticeUntil = now + 1500;
              }
            }
          }
        }
        if (active && city.contact(active)) {
          notice = "Impacto · Trave";
          noticeUntil = now + 1800;
        }
        acc -= 1 / 60;
      }
    }
    const body = active?.body ?? player.body;
    const { x, z } = started ? body.translation() : cars[0].body.translation(),
      v = body.linvel(),
      speed = rabelo.aboard ? rabelo.speed : Math.hypot(v.x, v.z);
    point.set(x, 0, z);
    if (import.meta.env.DEV)
      renderer.domElement.dataset.xyz = JSON.stringify(body.translation());
    if (
      !rabelo.aboard &&
      (active || !onPier(x, z)) &&
      probe.isPointInPath(riverPath, x, z, "evenodd") &&
      bridge.closestPointToPoint(point, true, nearest).distanceTo(point) > 5
    ) {
      if (!active && Math.abs(x - 48) < 18 && Math.abs(z - 580) < 30) {
        player.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        player.body.setTranslation({ x: 48, y: 4.1, z: 547 }, true);
      } else reset();
    }
    if (x < -1160 || x > 905 || z < -695 || z > 1270) reset();
    void stream(x, z);
    const vista = guide.current();
    const focusX = vista?.target[0] ?? x,
      focusZ = vista?.target[2] ?? z;
    updateTrees(focusX, focusZ, [170, 310, 420, 550][quality]);
    for (const sector of loaded.values())
      sector.detail(focusX, focusZ, [65, 115, 165, 220][quality]);
    for (const c of cars) {
      const pos = c.body.translation();
      const { x, z } = pos,
        dx = Math.sin(c.yaw),
        dz = Math.cos(c.yaw);
      const slope = (a: number, b: number) =>
        Math.atan((height(x + a, z + b) - height(x - a, z - b)) / 2);
      c.model.rotation.order = "YXZ";
      c.model.rotation.x = -slope(dx, dz);
      c.model.rotation.z = slope(dz, -dx);
      if (active === c) {
        const pulse = Math.max(0, nextCrash - now) / 340;
        c.model.rotation.x +=
          0.105 * recoil * pulse * Math.sin((1 - pulse) * Math.PI * 2);
        if (c.index === 2)
          c.model.rotation.z +=
            0.24 *
            (Number(keys.has("KeyA")) - Number(keys.has("KeyD"))) *
            Math.min(1, speed / 9);
      }
      c.model.position.set(x, height(x, z) + 0.635, z);
      c.model.rotation.y = c.yaw;
      const driver = c.model.getObjectByName("driver");
      if (driver) driver.visible = active === c;
    }
    player.root.visible = started && !active && !rabelo.aboard;
    const flight = rabelo.flight;
    if (flight) {
      player.root.visible = true;
      player.root.position.copy(flight);
      player.root.rotation.y = rabelo.jumpAngle;
      player.root.getObjectByName("arm1")!.rotation.x = -1;
      player.root.getObjectByName("arm-1")!.rotation.x = -1;
    }
    $("strong").hidden = !active && !rabelo.aboard;
    status.textContent = rabelo.aboard
      ? "Rabelo " + rabelo.number
      : active
        ? active.name
        : sitting
          ? player.sit(sitting.pos, sitting.yaw)
          : player.animate(menu.hidden ? dt : 0);
    if (!active && !flight) player.combat(punchTime, hand, down);
    voice.muted = muted || !menu.hidden || dialog.open;
    voice.volume = volume;
    if (menu.hidden && !dialog.open && !fm.wheel.open) {
      const effort =
        pressed("KeyW", "ArrowUp") !== pressed("KeyS", "ArrowDown");
      stuck =
        active && effort && speed < 0.6 && !keys.has("Space") ? stuck + dt : 0;
    }
    if (stuck > 4 && active && menu.hidden && !dialog.open && !fm.wheel.open)
      unstick();
    venue.hidden = !atVenue() || map.classList.contains("large");
    venue.textContent =
      speed > 0.6
        ? "Pare para entrar"
        : active
          ? "G · Oficina 05 · Pintar veículo"
          : atCafe()
            ? "G · Café da Ribeira"
            : "G · Fio do Douro · Loja de roupa";
    if (nearHome() && !map.classList.contains("large")) {
      venue.hidden = false;
      venue.textContent = active
        ? owned.includes(active)
          ? speed > 0.6
            ? "Casa 17 · Para junto à garagem"
            : "G · Guardar veículo e entrar"
          : "Casa 17 · Sai do veículo para entrar"
        : "G · Entrar em casa";
    }
    const targetCar = active || sitting ? undefined : nearby();
    hint.textContent =
      now < blockedUntil
        ? "Saída bloqueada · U para desatolar"
        : stuck > 1.3
          ? "U · Desatolar veículo"
          : active
            ? speed > 0.6
              ? "Trava para sair"
              : "F · Sair do veículo   /   U · Desatolar"
            : targetCar
              ? (targetCar.occupied
                  ? "F · Retirar condutor · "
                  : "F · Entrar · ") + targetCar.name
              : "Shift · Correr   /   Espaço · Saltar";
    if (active?.service)
      hint.textContent += active.siren
        ? " · L · Desligar sirene"
        : " · L · Ligar sirene";
    if (sitting) {
      hint.textContent = "T · Levantar";
      venue.hidden = true;
    } else if (!active && city.seat(player.body.translation()))
      hint.textContent = "T · Sentar na esplanada";
    if (rabelo.aboard) hint.textContent = rabelo.hint;
    else if (!active && rabelo.near(body.translation()))
      hint.textContent = "F · Embarcar no rabelo";
    const day = daylight(hour);
    beam.intensity = active ? 50 * (1 - day) : 0;
    if (active) {
      beam.position.copy(
        active.model.localToWorld(new T.Vector3(0, 0.35, -2.3)),
      );
      beam.target.position.copy(
        active.model.localToWorld(new T.Vector3(0, -0.8, -10)),
      );
    }
    for (const sector of loaded.values()) sector.illuminate(1 - day);
    sky.material.uniforms.day.value = day;
    lamps?.(1 - day);
    lighting(x, z, 1 - day);
    sun.intensity = 2.98 * day;
    scene.environmentIntensity = 0.025 + 0.31 * day;
    ambient.intensity = 0.59 + 0.48 * day;
    ambient.color.setRGB(0.49 + 0.2 * day, 0.61 + 0.22 * day, 1);
    scene.fog!.color.set("#132342").lerp(new T.Color("#d7d3c7"), day);
    sun.position.set(
      x + 60 * Math.cos(((hour - 6) * Math.PI) / 12),
      height(x, z) + 14 + 29 * day,
      z - 56,
    );
    sun.target.position.set(x, height(x, z), z);
    sky.material.uniforms.solar.value
      .copy(sun.position)
      .sub(sun.target.position)
      .normalize();
    const trafficState = city.draw(body.translation(), day < 0.5, !active);
    if (
      trafficState.countered &&
      !active &&
      !sitting &&
      !rabelo.aboard &&
      !down
    ) {
      punchTime = 0;
      queuedPunch = false;
      down = 1.75;
      audio?.thump(0.84);
      notice = "Contra-ataque · Recua depois do golpe";
      noticeUntil = now + 1700;
    }
    const nearestPerson = trafficState.closest;
    person =
      nearestPerson &&
      nearestPerson.distance < (active ? 8 : 5) &&
      (!active || speed < 0.6)
        ? nearestPerson.id
        : undefined;
    $("#social").textContent =
      (driverNotice > 0 && notice === "O condutor saiu do veículo") ||
      now < noticeUntil ||
      (notice.startsWith("Soco") && punchTime > 0 && punchTime <= 0.34)
        ? notice
        : mobile
          ? now < blockedUntil
            ? "Saída bloqueada · Toca em Repor"
            : active && speed > 0.6
              ? "Trava para sair"
              : ""
          : person !== undefined
            ? "E · Conversar"
            : active
              ? "H · Buzinar"
              : "";
    const nav = navigate([x, z], chat.target());
    $("#street").textContent = rabelo.aboard ? "Rio Douro" : nav.street;
    const destination = chat.label(nav.route);
    $("#destination").textContent = mobile
      ? destination.replace(" · X para remover", "")
      : destination;
    map.dataset.route = String(nav.route?.points.length || 0);
    clock.dataset.people = String(trafficState.people);
    clock.textContent =
      localTime(hour) + " · " + (muted || volume === 0 ? "Sem som" : "Som");
    fm.sync(!!active || rabelo.aboard, menu.hidden && !muted ? volume : 0);
    audio?.update(
      menu.hidden && !muted ? volume : 0,
      !!active || rabelo.running,
      speed,
      Math.min(1, trafficState.visible / 10),
      rabelo.aboard,
      rabelo.takeImpact(),
      trafficState.siren,
    );
    clock.dataset.signal = trafficState.phase;
    clock.dataset.vehicles = String(trafficState.visible);

    if (!started || menu.hidden) riverTime.value += dt;
    const target = new T.Vector3(
      x,
      active ? height(x, z) + 1.55 : body.translation().y + 0.32,
      z,
    );
    if (rabelo.aboard) target.y = 0.65;
    if (flight) target.copy(flight).y += 0.7;
    if (sitting) target.copy(sitting.pos).add(new T.Vector3(0, 1.08, 0));
    darkness.value = 1 - day;
    wake.value.set(x, z, rabelo.wakeAngle, rabelo.aboard ? speed : 0);
    waterfront.update(day);

    if (aerial) {
      camera.position.set(-80, 255, 312);
      camera.lookAt(-80, 60, 311);
    } else if ((!started && cathedralStart) || seView) {
      camera.position.set(-93, height(-93, 311) + 5.2, 307);
      camera.lookAt(-51, height(-53, 311) + 14, 311);
    } else if ((!started && bridgeStart) || panorama) {
      camera.position.copy(
        waterfront.root.localToWorld(new T.Vector3(18, 3, 155)),
      );
      camera.lookAt(waterfront.root.localToWorld(new T.Vector3(107, 15, 0)));
    } else if (!started && bento) {
      camera.position.set(-5, height(x, z) + 5.6, 4);
      camera.lookAt(31, height(x, z) + 8, -6);
    } else if (!started) {
      camera.position.set(x - 4.9, height(x, z) + 1.95, z + 4.4);
      camera.lookAt(x + 1.6, height(x, z) + 2.1, z - 6.7);
    } else {
      const d = rabelo.aboard
        ? 18
        : mode === 1
          ? 4
          : mode === 2
            ? 14
            : active
              ? dist + speed * 0.08
              : dist * 0.65;
      const desired = new T.Vector3(
        Math.sin(yaw + orbit) * d,
        rabelo.aboard
          ? 0.88 + 6.12 * rabelo.clearance
          : mode === 2
            ? 10
            : mode === 1
              ? 1
              : active
                ? 1.1
                : 1.03,
        Math.cos(yaw + orbit) * d,
      ).add(target);
      // Probe the full requested arm every frame. A clipped position must
      // never become the next frame's probe length.
      const delta = desired.sub(target),
        len = delta.length();
      const hit = physics.castRay(
        new R.Ray(target, delta.normalize()),
        len,
        true,
        undefined,
        undefined,
        undefined,
        body,
      );
      const available =
        hit && !rabelo.aboard && !onPier(x, z)
          ? Math.max(0.15, hit.timeOfImpact - 0.35)
          : len;
      boomLength = Math.min(
        available,
        T.MathUtils.lerp(boomLength, available, 1 - Math.exp(-dt * 9)),
      );
      camera.position.copy(target).addScaledVector(delta, boomLength);
      if (import.meta.env.DEV)
        renderer.domElement.dataset.boom = boomLength.toFixed(4);
      camera.lookAt(target);
      draw(x, z, active ? yaw : yaw + orbit, chat.target(), nav.route?.points);
      $("output").textContent = String(Math.round(speed * 3.6));
    }
    const tour = guide.current();
    if (tour) {
      const [ex, ey, ez] = tour.eye,
        [tx, ty, tz] = tour.target;
      tourCamera.position.set(ex, height(ex, ez) + ey, ez);
      tourCamera.lookAt(tx, height(tx, tz) + ty, tz);
      const horizontal = innerWidth > 700;
      tourCamera.setViewOffset(
        innerWidth,
        innerHeight,
        horizontal ? Math.min(innerWidth * 0.23, 185) : 0,
        horizontal ? 0 : innerHeight * 0.245,
        innerWidth,
        innerHeight,
      );
      sky.position.copy(tourCamera.position);
      renderer.render(scene, tourCamera);
    } else {
      sky.position.copy(camera.position);
      renderer.render(scene, camera);
    }
    frames++;
    if (now - time > 1000) {
      if (mobile && menu.hidden && !document.hidden && now - time < 1800) {
        const fps = (1000 * frames) / (now - time);
        const next = T.MathUtils.clamp(
          scale + (fps < 24 ? -0.1 : fps > 43 ? 0.05 : 0),
          0.7,
          1,
        );
        if (next !== scale) {
          scale = next;
          resize();
        }
      }
      debug.textContent =
        Math.round((1000 * frames) / (now - time)) +
        " FPS · " +
        loaded.size +
        " setores · " +
        renderer.info.render.calls +
        " chamadas · " +
        Math.round(renderer.info.render.triangles / 1000) +
        "k tri · " +
        x.toFixed(1) +
        " / " +
        z.toFixed(1);
      frames = 0;
      time = now;
    }
    requestAnimationFrame(frame);
  }
  frame(performance.now());
  bar.hidden = true;
  play.hidden = false;
}
start().catch((e) => {
  console.error(e);
  $("#location").textContent =
    "Falha ao carregar o mapa ou WebGL 2. " + e.message;
});

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  void navigator.serviceWorker.register("/sw.js").catch(console.warn);
}
