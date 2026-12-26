# Fase 5 · Gaia e Porto

Em 21 de dezembro de 2026 usámos a rede local de OpenStreetMap (© OpenStreetMap contributors, ODbL 1.0), os jardins e o inventário de árvores descritos em DATA_SOURCES.md. As capturas de Lisboa fornecidas pelo utilizador serviram de referência para os detalhes das fachadas e a leitura do mapa. As duas lojas e a sua localização são fictícias.

## Circular

A partir de qualquer ponto, J marca a zona comercial de Gaia no GPS. M abre o mapa. A camada blocks.png usa a grelha do terreno e os contornos finais dos quarteirões. A linha violeta assinala o percurso e o círculo dourado identifica a loja e oficina. O jogo procura uma saída automática após quatro segundos de simulação com tentativa de movimento abaixo de 0,6 m/s e sem travão de mão. Pode usar U imediatamente. A recuperação depende de haver espaço livre num raio de 90 m e conserva o destino.

## Entrar e personalizar

A partida de Gaia fica na área de acesso de 16 metros. Para entrar, pare e prima G. A pé abre a loja Fio do Douro. WASD movimenta a personagem no interior. Ao volante de um dos dois coupés abre a Oficina 05 com uma vista rotativa da carroçaria. As setas horizontais mudam a cor da pré-visualização. Enter confirma e grava o casaco ou a pintura individual no armazenamento local deste navegador. G ou Esc sai sem aplicar alterações pendentes. As cores são gratuitas. Os interiores são cenas separadas, com a simulação exterior suspensa. A oficina ainda não armazena veículos.

## Auditoria

A geração com npm run world:build executa scripts/clearance.py depois da exportação. Para verificar os dados já gerados, execute `.venv/bin/python scripts/clearance.py --check`. A verificação usa os segmentos completos e inclui os vértices das curvas.

O mapa original tinha 8 589 polígonos de edifícios. Em 1 338 casos tocavam ou atravessavam o eixo de uma via. Foram ajustados 4 140 contornos, incluindo os que invadiam apenas as margens. Os 8 555 polígonos resultantes alimentam o desenho, as colisões e o mapa. A cache dos setores tem uma nova versão.

As larguras de 6 e 9 m são estimativas para o jogo. O recorte deixa ainda uma margem para a simplificação dos contornos. Dos 321 estacionados, 221 ficaram no mapa, contando os reposicionados. Foram excluídas 428 árvores demasiado próximas dos eixos. O teste verifica uma distância superior a 2,55 m do centro das vias aos retângulos de colisão do estacionamento. Nas 1 729 vias, também testa a meia diagonal do colisor do coupé e da mota, acrescida de 20 cm, contra casas e estacionados. É uma verificação geométrica bidimensional. Não abrange o trânsito em movimento, o relevo, os elementos especiais da ponte ou trajetórias afastadas do eixo.
