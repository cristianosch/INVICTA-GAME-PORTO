const stations = [
  ["Desligar", ""],
  ["Nova Era", "https://centova.radio.com.pt/proxy/478?mp=/stream"],
  ["Rádio Nova", "https://centova.radio.com.pt/proxy/528?mp=/stream"],
  ["Comercial", "https://stream-icy.bauermedia.pt/comercial.mp3"],
  ["M80", "https://stream-icy.bauermedia.pt/m80.mp3"],
  [
    "RFM",
    "https://playerservices.streamtheworld.com/api/livestream-redirect/RFM_SC",
  ],
];
export function radio() {
  const hud = document.createElement("div");
  hud.id = "radio";
  document.querySelector("aside")!.append(hud);
  const wheel = document.createElement("dialog");
  wheel.id = "tuner";
  wheel.innerHTML =
    "<b>RÁDIO · PORTO</b><span>← → escolher · Enter ouvir<br>Q fechar</span>";
  wheel.onclose = () => {
    if (!wheel.open) wheel.remove();
  };
  let current = 1,
    selected = 1,
    stream: HTMLAudioElement | undefined,
    gain = 0.35;
  function show(state: string) {
    hud.textContent =
      "Q · " + (current ? stations[current][0] : "Rádio desligada") + state;
  }
  let cleanup = () => {};
  let timer = 0;
  function stop() {
    clearTimeout(timer);
    cleanup();
    cleanup = () => {};

    const old = stream;
    stream = undefined;
    if (old) {
      old.pause();
      old.removeAttribute("src");
      old.load();
    }
  }
  function play() {
    stop();
    show("");
    if (!current) return;
    const audio = new Audio();
    stream = audio;
    audio.volume = gain;
    show(" · A ligar…");
    timer = window.setTimeout(() => {
      if (audio === stream) show(" · Ligação lenta");
    }, 12000);
    audio.onplaying = () => {
      if (audio === stream) clearTimeout(timer);
      if (audio === stream) show(" · Direto");
    };
    audio.onwaiting = () => {
      if (audio === stream) show(" · A ligar…");
    };
    const failed = () => {
      if (audio === stream) {
        clearTimeout(timer);
        show(" · Sem sinal");
      }
    };
    audio.onerror = failed;
    const url = stations[current][1];
    // Estas emissões ICY não aceitam pedidos Range. Ler sequencialmente
    // quando o navegador suporta MP3 no MediaSource.
    if (
      url.includes("centova.radio.com.pt") &&
      window.MediaSource?.isTypeSupported("audio/mpeg")
    ) {
      const source = new MediaSource();
      const controller = new AbortController();
      const objectURL = URL.createObjectURL(source);
      cleanup = () => {
        controller.abort();
        URL.revokeObjectURL(objectURL);
      };
      source.addEventListener(
        "sourceopen",
        async () => {
          try {
            const buffer = source.addSourceBuffer("audio/mpeg");
            const response = await fetch(url, { signal: controller.signal });
            if (!response.ok || !response.body) throw Error();
            const reader = response.body.getReader();
            const pump = async () => {
              if (controller.signal.aborted) return;
              try {
                if (
                  buffer.buffered.length &&
                  audio.currentTime - buffer.buffered.start(0) > 40
                ) {
                  buffer.remove(0, audio.currentTime - 15);
                  return;
                }
                const chunk = await reader.read();
                if (chunk.done) throw Error();
                buffer.appendBuffer(new Uint8Array(chunk.value));
              } catch {
                if (!controller.signal.aborted) failed();
              }
            };
            buffer.onupdateend = pump;
            buffer.onerror = failed;
            await pump();
          } catch {
            if (audio !== stream) return;
            cleanup();
            audio.src = url;
            void audio.play().catch(failed);
          }
        },
        { once: true },
      );
      audio.src = objectURL;
    } else audio.src = url;
    void audio.play().catch(failed);
  }
  const buttons = stations.map(([name], i) => {
    const btn = document.createElement("button");
    const angle = (i * 2 * Math.PI) / stations.length;
    btn.style.left = 50 + 38 * Math.sin(angle) + "%";
    btn.style.top = 50 - 38 * Math.cos(angle) + "%";
    btn.textContent = name;
    btn.onclick = () => {
      current = i;
      wheel.close();
      play();
    };
    wheel.append(btn);
    return btn;
  });
  function focus() {
    buttons[selected].focus();
  }
  wheel.onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === "q" || e.key === "Q") wheel.close();
    if (e.key.startsWith("Arrow")) {
      e.preventDefault();
      selected =
        (buttons.indexOf(document.activeElement as HTMLButtonElement) +
          stations.length +
          (/Right|Down/.test(e.key) ? 1 : -1)) %
        stations.length;
      focus();
    }
  };
  hud.hidden = true;
  return {
    wheel,
    toggle() {
      if (wheel.open) wheel.close();
      else {
        selected = current;
        document.body.append(wheel);
        wheel.showModal();
        focus();
      }
    },
    sync(inCar: boolean, volume: number) {
      hud.hidden = !inCar;
      gain = volume * 0.65;
      if (!inCar || !volume) {
        if (stream) stop();
        if (wheel.open && !inCar) wheel.close();
        show(volume ? "" : " · Sem som");
      } else if (!stream && current) play();
      else if (stream && stream.volume !== gain) stream.volume = gain;
    },
  };
}
