import "./mobile.css";

const override = new URLSearchParams(location.search).get("mobile");
export const mobile =
  override === null
    ? matchMedia("(pointer: coarse)").matches
    : override === "1";
document.body.classList.toggle("mobile", mobile);

interface State {
  mode: "off" | "foot" | "car" | "boat" | "home" | "shop" | "map";
  service: boolean;
  siren: boolean;
  talk: boolean;
  venue: string;
  enter: string;
  houseAction: string;
  seat: boolean;
  seated: boolean;
}
export function touchControls(
  canvas: HTMLCanvasElement,
  punch: () => void,
  look: (orbit: number, zoom: number) => void,
) {
  const pad = document.createElement("div");
  pad.id = "touchPad";
  pad.hidden = true;
  pad.innerHTML =
    '<div class="tools"></div><div id="stick" aria-label="Movimento"><i></i></div><div class="actions"></div>';
  document.body.append(pad);
  const stick = pad.querySelector<HTMLElement>("#stick")!;
  const knob = stick.querySelector("i")!;
  const fingers = new Map<number, string[]>();
  const points = new Map<number, [number, number]>();
  let mode: State["mode"] = "off",
    signature = "",
    stickId = -1;
  function send(code: string, down: boolean) {
    window.dispatchEvent(
      new KeyboardEvent(down ? "keydown" : "keyup", { code }),
    );
  }
  let held = new Set<string>();
  function hold(id: number, codes: string[]) {
    const previous = held;
    if (codes.length) fingers.set(id, codes);
    else fingers.delete(id);
    const current = new Set([...fingers.values()].flat());
    // A pedal overrides vertical stick movement without interrupting steering.
    if (mode === "car" || mode === "boat") {
      const pedals = [...fingers].filter(([id]) => id !== stickId);
      if (pedals.some(([, codes]) => codes.includes("KeyS")))
        current.delete("KeyW");
      else if (pedals.some(([, codes]) => codes.includes("KeyW")))
        current.delete("KeyS");
    }
    held = current;
    previous.forEach((k) => {
      if (!current.has(k)) send(k, false);
    });
    current.forEach((k) => {
      if (!previous.has(k)) send(k, true);
    });
  }
  function release(id: number) {
    if (id === stickId) {
      stickId = -1;
      knob.style.transform = "";
    }
    points.delete(id);
    hold(id, []);
  }
  function reset() {
    for (const id of [...fingers.keys(), stickId]) release(id);
    points.clear();
  }
  window.addEventListener("blur", reset);
  window.addEventListener("resize", reset);
  document.addEventListener("visibilitychange", reset);
  document.addEventListener("contextmenu", (e) => {
    if (pad.contains(e.target as Node)) e.preventDefault();
  });
  function steer(e: PointerEvent) {
    const b = stick.getBoundingClientRect(),
      r = b.width / 2;
    const x = (e.clientX - b.left - r) / r,
      y = (e.clientY - b.top - r) / r;
    const len = Math.hypot(x, y),
      scale = (r * 0.61) / Math.max(1, len);
    knob.style.transform = `translate(${x * scale}px,${y * scale}px)`;
    const codes: string[] = [];
    if (Math.abs(x) > 0.23 * Math.max(1, len))
      codes.push(x < 0 ? "KeyA" : "KeyD");
    const deadZone = mode === "car" || mode === "boat" ? 0.32 : 0.23;
    if (Math.abs(y) > deadZone * Math.max(1, len))
      codes.push(y < 0 ? "KeyW" : "KeyS");
    if (mode === "foot" && len > 0.8) codes.push("ShiftLeft");
    hold(e.pointerId, codes);
  }
  stick.onpointerdown = (e) => {
    if (stickId !== -1) return;
    stick.setPointerCapture(e.pointerId);
    stickId = e.pointerId;
    steer(e);
  };
  stick.onpointermove = (e) => {
    if (e.pointerId === stickId) steer(e);
  };
  function button(
    tool: boolean,
    code: string,
    label: string,
    continuous = false,
  ) {
    const btn = document.createElement("button");
    btn.dataset.code = code;
    btn.textContent = label;
    pad.querySelector(tool ? ".tools" : ".actions")!.append(btn);
    if (continuous) {
      btn.onpointerdown = (e) => {
        btn.setPointerCapture(e.pointerId);
        hold(e.pointerId, [code]);
      };
    } else
      btn.onclick = () => {
        if (code === "Punch") punch();
        else {
          send(code, true);
          send(code, false);
        }
      };
    return btn;
  }
  const pause = button(true, "Escape", "Ⅱ");
  pause.ariaLabel = "Pausa";
  const camera = button(true, "KeyC", "Câmara"),
    radio = button(true, "KeyQ", "Rádio"),
    rescue = button(true, "KeyU", "Repor");
  const clear = button(true, "KeyX", "Limpar GPS"),
    home = button(true, "KeyK", "Casa"),
    shop = button(true, "KeyJ", "Loja"),
    close = button(true, "KeyM", "Voltar");
  const enter = button(false, "KeyF", "Entrar"),
    use = button(false, "KeyG", "Entrar"),
    talk = button(false, "KeyE", "Falar"),
    sit = button(false, "KeyT", "Sentar");
  const horn = button(false, "KeyH", "Buzina"),
    siren = button(false, "KeyL", "Sirene"),
    fight = button(false, "Punch", "Soco");
  const jump = button(false, "Space", "Saltar", true),
    reverse = button(false, "KeyS", "Travar / Ré", true),
    gas = button(false, "KeyW", "Gás", true);
  const left = button(false, "ArrowLeft", "‹"),
    right = button(false, "ArrowRight", "›"),
    ok = button(false, "Enter", "OK");
  for (const el of [pad, canvas]) {
    el.addEventListener("lostpointercapture", (e) =>
      release((e as PointerEvent).pointerId),
    );
    el.addEventListener("pointercancel", (e) =>
      release((e as PointerEvent).pointerId),
    );
    el.addEventListener("pointerup", (e) =>
      release((e as PointerEvent).pointerId),
    );
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (
      e.pointerType === "mouse" ||
      pad.hidden ||
      mode === "map" ||
      mode === "shop" ||
      mode === "home"
    )
      return;
    canvas.setPointerCapture(e.pointerId);
    points.set(e.pointerId, [e.clientX, e.clientY]);
  });
  canvas.addEventListener("pointermove", (e) => {
    const prev = points.get(e.pointerId);
    if (!prev) return;
    const other = [...points].find(([id]) => id !== e.pointerId)?.[1];
    if (other) {
      const distance = (x: number, y: number) =>
        Math.hypot(x - other[0], y - other[1]);
      look(0, (distance(...prev) - distance(e.clientX, e.clientY)) * 0.035);
    } else look((prev[0] - e.clientX) * 0.009, 0);
    points.set(e.pointerId, [e.clientX, e.clientY]);
  });
  return (s: State) => {
    const key = JSON.stringify(s);
    if (key === signature) return;
    signature = key;
    if (s.mode !== mode) {
      reset();
      mode = s.mode;
    }
    pad.hidden = mode === "off";
    if (pad.hidden) return;
    pad.dataset.mode = mode;
    const foot = mode === "foot",
      car = mode === "car",
      boat = mode === "boat",
      inside = mode === "shop" || mode === "home",
      world = car || boat || foot;
    stick.ariaLabel = car || boat
      ? "Cima para acelerar, baixo para travar e recuar, lados para virar"
      : "Movimento";
    stick.hidden = mode === "map" || s.seated;
    for (const btn of [clear, home, shop, close]) btn.hidden = mode !== "map";
    pause.hidden = camera.hidden = !world;
    radio.hidden = rescue.hidden = !(car || boat);
    const garage = s.houseAction === "Mota" || s.houseAction === "Coupé";
    enter.hidden =
      mode === "home" ? !garage : !world || s.seated || (foot && !s.enter);
    enter.textContent = foot
      ? s.enter
      : mode === "home"
        ? s.houseAction
        : "Sair";
    use.hidden = !(inside || boat || (world && s.venue));
    use.textContent = inside ? "Sair" : boat ? "Motor" : s.venue;
    talk.hidden =
      mode === "home" ? garage || !s.houseAction : !(s.talk && (foot || car));
    talk.textContent = inside ? "Usar" : "Falar";
    sit.hidden = !foot || !s.seat;
    sit.textContent = s.seated ? "Levantar" : "Sentar";
    horn.hidden = !car;
    siren.hidden = !car || !s.service;
    siren.setAttribute("aria-pressed", String(s.siren));
    fight.hidden = !foot || s.seated;
    jump.hidden = !world || s.seated;
    jump.textContent = car ? "Mão" : "Saltar";
    reverse.hidden = gas.hidden = !(car || boat);
    left.hidden = right.hidden = ok.hidden = mode !== "shop";
  };
}
