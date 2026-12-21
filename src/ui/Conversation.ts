import type { Point } from "../world/World";

export function conversation(
  dialog: HTMLDialogElement,
  article: HTMLElement,
  sites: Record<string, Point>,
) {
  const names = [
    "Inês",
    "Rui",
    "Leonor",
    "Manuel",
    "Sofia",
    "João",
    "Clara",
    "Tiago",
  ];
  const labels: Record<string, string> = {
    clerigos: "Clérigos",
    se: "Sé",
    bento: "São Bento",
  };
  let goal: string | undefined;
  function open(id: number, driving: boolean, hour: number) {
    const greeting =
      hour < 6 || hour >= 20
        ? "Boa noite"
        : hour < 13
          ? "Bom dia"
          : "Boa tarde";
    article.innerHTML = `<h2>${names[id % names.length]}</h2><p>${greeting}! ${driving ? "Quer indicações para seguir viagem?" : "Precisa de ajuda para explorar a cidade?"}</p><button id="say">Cumprimentar</button><button id="ask">Pedir indicações</button>`;
    const reply = article.querySelector("p")!;
    article.querySelector<HTMLButtonElement>("#say")!.onclick = () => {
      reply.textContent = driving
        ? "Boa viagem! Cuidado com as passadeiras."
        : [
            "Aproveite a vista sobre o Douro!",
            "Que bom vê-lo por cá!",
            "Hoje é um bom dia para passear.",
          ][id % 3];
    };
    article.querySelector<HTMLButtonElement>("#ask")!.onclick = () => {
      reply.textContent = "Onde quer ir?";
      article.querySelectorAll("button").forEach((button) => button.remove());
      for (const key of Object.keys(labels)) {
        const button = document.createElement("button");
        button.textContent = labels[key];
        button.onclick = () => {
          goal = key;
          dialog.close();
        };
        article.append(button);
      }
    };
    dialog.showModal();
  }
  return {
    open,
    pin(point: Point) {
      goal = "pin";
      sites.pin = point;
    },
    clear() {
      goal = undefined;
    },
    target() {
      return goal ? sites[goal] : undefined;
    },
    label(route: { meters: number; name: string; gap: number } | null) {
      if (!goal) return "";
      if (!route)
        return "Sem ligação à rede · Escolha outra rua · X para remover";
      const name = labels[goal] || route.name || "Destino";
      return (
        name +
        " · " +
        (route.meters < 10
          ? route.gap > 15
            ? "Fim da rota"
            : "Chegou"
          : Math.round(route.meters) + " m") +
        " · X para remover"
      );
    },
  };
}
