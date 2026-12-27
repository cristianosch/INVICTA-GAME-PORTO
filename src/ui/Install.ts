export {};

interface InstallPrompt extends Event {
  prompt(): Promise<unknown>;
}

const button = document.querySelector<HTMLButtonElement>("#install")!;
const help = document.querySelector<HTMLDialogElement>("#installHelp")!;
help.remove();
help.addEventListener("close", () => help.remove());
const standalone = matchMedia("(display-mode: standalone)");
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
let pending: InstallPrompt | undefined;
let installed = false;

function refresh() {
  button.hidden = installed || standalone.matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (button.hidden && help.open) help.close();
}

function instructions() {
  if (!window.isSecureContext)
    return "Abre o jogo por HTTPS para o instalar. Neste endereço podes continuar a jogar no navegador.";
  if (ios)
    return "No Safari, toca em Partilhar e escolhe Adicionar ao ecrã principal. Se aparecer a opção Abrir como aplicação web, ativa-a. Toca em Adicionar.";
  if (/Android/.test(navigator.userAgent))
    return "No menu do navegador, procura Instalar aplicação ou Adicionar ao ecrã principal. Se a opção não aparecer, abre o jogo no Chrome.";
  if (/Macintosh/.test(navigator.userAgent) && !/Chrome/.test(navigator.userAgent))
    return "No Safari, abre Ficheiro e escolhe Adicionar à Dock. Também podes usar a opção de instalação do Chrome ou Edge.";
  return "No Chrome ou Edge, procura o ícone de instalação na barra de endereço ou a opção de instalar no menu do navegador. Se estiver indisponível, podes continuar a jogar aqui.";
}

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  pending = event as InstallPrompt;
  refresh();
});
window.addEventListener("appinstalled", () => {
  installed = true;
  pending = undefined;
  refresh();
});
standalone.addEventListener("change", refresh);
help.addEventListener("keydown", (event) => event.stopPropagation());
button.onclick = async () => {
  if (pending) {
    const request = pending;
    pending = undefined;
    try {
      await request.prompt();
      return;
    } catch {
      // The browser may have revoked a previously issued prompt.
    }
  }
  help.querySelector("p")!.textContent = instructions();
  document.body.append(help);
  help.showModal();
};
refresh();
