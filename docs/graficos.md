# INVICTA · Ambiente visual de 26 de dezembro de 2026

[Comparar as capturas na Avenida de Diogo Leite](comparar.html). As posições iniciais são iguais. A altura e a distância da câmara foram alteradas. Os peões e a hora variam durante a simulação.

A qualidade inicial é Alta. A seleção em Definições fica guardada no navegador. Média e Baixa dispensam o mapa de sombras. Ultra amplia a área de carregamento dos edifícios. As seis texturas e a iluminação são preparadas antes de Jogar em todas as opções. Se faltar uma textura, é usada uma cor neutra ou uma normal plana.

## Fontes

Recursos do Poly Haven obtidos em 26 de dezembro de 2026 sob [CC0](https://polyhaven.com/license). Os ficheiros locais ficam em public/assets/porto.

- [Asphalt 02](https://polyhaven.com/a/asphalt_02), [Cobblestone Floor 05](https://polyhaven.com/a/cobblestone_floor_05) e [Plastered Wall 02](https://polyhaven.com/a/plastered_wall_02) em JPEG 2K, cor e normais OpenGL.
- [Venice Sunset](https://polyhaven.com/a/venice_sunset) em HDR 1K para reflexos e luz ambiente. O céu visível continua procedural.

A referência [Sete Colinas](https://gtalisbon.vercel.app/) indica cerca de 300 MB no primeiro acesso. A comparação visual usa as capturas enviadas pelo jogador. Os tamanhos medidos no INVICTA são do Chromium local com Vite em desenvolvimento, somando transferSize dos recursos até ao clique em Jogar, com rádio externa bloqueada. Antes, 18,9 MB. Depois, 36,9 MB. A compilação de produção, a cache e o alojamento podem alterar estes valores. A memória de vídeo usada pelas imagens descodificadas é superior à transferência.

Para repetir as capturas finais, executar `npx playwright test visual.spec.ts`. As imagens anteriores são conservadas.
