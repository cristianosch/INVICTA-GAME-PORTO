import credits from "./credits.json";
import type { Point } from "../world/World";
type Place = {
  name: string;
  area: string;
  photo: keyof typeof credits;
  description: string;
  point: Point;
  eye: [number, number, number];
  target: [number, number, number];
};
export const places: Place[] = [
  {
    name: "Torre dos Clérigos",
    area: "Cordoaria",
    photo: "20141190",
    description:
      "Olha para cima. As cornijas separam os andares da torre e o granito vai estreitando até ao campanário. Procura o relógio por baixo dos sinos.",
    point: [-314, -6],
    eye: [-351, 26, 43],
    target: [-305, 33, -8],
  },
  {
    name: "Capela das Almas",
    area: "Rua de Santa Catarina",
    photo: "9781389",
    description:
      "Os azulejos azuis e brancos envolvem a esquina. Colocados em 1929, contam episódios da vida de São Francisco de Assis e de Santa Catarina.",
    point: [442, -472],
    eye: [426, 4, -461],
    target: [449, 8, -471],
  },
  {
    name: "Igreja do Carmo",
    area: "Praça de Gomes Teixeira",
    photo: "41132887",
    description:
      "Repara nas colunas que enquadram a entrada e nas curvas da pedra acima das janelas. Vista da praça, a igreja parece formar um só conjunto com a dos Carmelitas.",
    point: [-442, -189],
    eye: [-437, 3, -173],
    target: [-442, 7, -197],
  },
  {
    name: "Sé do Porto",
    area: "Terreiro da Sé",
    photo: "16042389",
    description:
      "Do terreiro, procura a rosácea entre as duas torres. As ameias dão à catedral a silhueta de uma fortaleza.",
    point: [-65.23, 315.11],
    eye: [-93, 5, 307],
    target: [-53, 14, 311],
  },
  {
    name: "Estação de São Bento",
    area: "Praça de Almeida Garrett",
    photo: "59061742",
    description:
      "Por trás da fachada de pedra fica o átrio que vês na fotografia. Os seus painéis de azulejos retratam cenas da história e do quotidiano de Portugal.",
    point: [15, 4],
    eye: [-4, 5, 4],
    target: [32, 9, -6],
  },
  {
    name: "Ponte D. Luís I",
    area: "Porto e Gaia",
    photo: "20128006",
    description:
      "O grande arco metálico une as duas margens do Douro. Observa as treliças e os dois tabuleiros. No jogo podes atravessar o inferior a pé ou de veículo.",
    point: [120, 596],
    eye: [-38, 4, 603],
    target: [125, 17, 634],
  },
  {
    name: "Mosteiro da Serra do Pilar",
    area: "Vila Nova de Gaia",
    photo: "32994477",
    description:
      "Na encosta de Gaia, a igreja circular distingue-se acima do tabuleiro superior da ponte. Procura a cúpula e a longa sucessão de arcos.",
    point: [241, 773],
    eye: [165, 52, 707],
    target: [211, 61, 782],
  },
];
export function cityGuide(
  dialog: HTMLDialogElement,
  article: HTMLElement,
  pin: (point: Point, name: string) => void,
) {
  let index = 0;
  const close = dialog.querySelector<HTMLButtonElement>("#close")!;
  function render() {
    const p = places[index],
      ref = credits[p.photo];
    article.innerHTML = `<header>GUIA DA CIDADE <span>${index + 1} / ${places.length}</span></header>
 <figure><img title="${ref.title} · Miniatura WebP" alt="${p.name}" src="/guia/${p.photo}.webp"><figcaption><a target="_blank" rel="noopener noreferrer" href="${ref.page}">${ref.author} · Wikimedia Commons</a> · <a target="_blank" rel="noopener noreferrer" href="${ref.licenseUrl}">${ref.license}</a></figcaption></figure>
 <small>${p.area}</small><h2>${p.name}</h2><p>${p.description}</p>
 <nav><button aria-label="Anterior">←</button><button id="guideRoute">Traçar rota</button><button aria-label="Seguinte">→</button></nav>
 <select aria-label="Escolher local">${places.map((v, i) => `<option value="${i}" ${i === index ? "selected" : ""}>${v.name}</option>`).join("")}</select>`;
    const [prev, route, next] = Array.from(article.querySelectorAll("button"));
    prev.onclick = () => move(-1);
    next.onclick = () => move(1);
    route.onclick = () => {
      pin(p.point, p.name);
      dialog.close();
    };
    const select = article.querySelector("select")!;
    select.onchange = () => {
      index = +select.value;
      render();
    };
  }
  function move(step: number) {
    index = (index + step + places.length) % places.length;
    render();
    close.focus();
  }
  dialog.addEventListener("keydown", (event) => {
    if (!dialog.classList.contains("guide")) return;
    event.stopPropagation();
    if (event.code === "KeyI") dialog.close();
    else if (event.target instanceof HTMLSelectElement) return;
    else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      move(event.key === "ArrowRight" ? 1 : -1);
    }
  });
  dialog.addEventListener("close", () => {
    if (dialog.classList.contains("guide")) {
      dialog.classList.remove("guide");
      article.replaceChildren();
    }
  });
  return {
    open() {
      dialog.classList.add("guide");
      close.setAttribute("aria-label", "Fechar");
      render();
      dialog.showModal();
    },
    current() {
      return dialog.open && dialog.classList.contains("guide")
        ? places[index]
        : undefined;
    },
  };
}
