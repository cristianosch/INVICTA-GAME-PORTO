# Porto em 20 de dezembro de 2026
© OpenStreetMap contributors, ODbL 1.0. Quatro consultas map.json à [API 0.6](https://wiki.openstreetmap.org/wiki/API_v0.6) e [relação do Douro](https://www.openstreetmap.org/relation/3688750). Limites WGS84 de -8.625 a -8.600 e 41.134 a 41.152. O primeiro recorte map.json só serve de alternativa. porto.json contém uma resposta HTTP 406 do Overpass e é ignorado. O pedido integral à API devolveu 400. A descarga em quadrantes usa cache, intervalo e até duas tentativas. Não usar a API para sincronização regular. Para expansão avaliar [Geofabrik PBF](https://download.geofabrik.de/europe/portugal.html).

PyProj converte para EPSG:3763, origem -8.6110,41.1456. Shapely repara polígonos, recorta e agrupa pelo centroide. Deduplicação por ID de via. 8589 polígonos de vias fechadas com building, sem reconstrução das relações multipolígono de edifícios. 22 alturas numéricas OSM, 1184 estimadas a 3,2 m por piso, 7383 estimadas entre 7 e 16 m pelo ID. 1729 linhas selecionadas, incluindo vias pedonais, com larguras e marcações ilustrativas. Água pelo contorno exterior, sem subtrair ilhas. O modelo da ponte usa o eixo OSM 165660759 e dimensões visuais aproximadas.

## Alternativas avaliadas, sem importação
- [DGT LiDAR](https://www.dgterritorio.gov.pt/descarregamento-de-dados-lidar-de-portugal-continental) é a prioridade para o relevo. [Copernicus DEM](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM) GLO-30 tem resolução mais baixa e [licença específica](https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/DEM/resources/license/License-COPDEM-30.pdf).
- [Porto Digital](https://opendata.porto.digital/) requer verificação por conjunto. [Overture](https://docs.overturemaps.org/attribution/) em GeoParquet e [Microsoft](https://github.com/microsoft/GlobalMLBuildingFootprints) em GeoJSON comprimido exigem validar atribuição por versão e comparar sobreposições antes de incorporar.
- [Poly Haven](https://polyhaven.com/license) disponibiliza recursos CC0. Não foram descarregados recursos artísticos.

## Fase 3 · 20 de dezembro de 2026
[Copernicus GLO-30, quadrícula N41 W009](https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N41_00_W009_00_DEM/Copernicus_DSM_COG_10_N41_00_W009_00_DEM.tif) em data/raw/porto-dem.tif. O processamento lê o ficheiro em cache e descarrega-o se faltar. O modelo de superfície inclui construções. A reamostragem a 10 m não aumenta a resolução real de cerca de 30 m. Para jogabilidade, subtraem-se 6 m, fixa-se o Douro a 3 m, suaviza-se a grelha em 24 passagens e limitam-se desníveis entre amostras vizinhas a 2,4 m. Cotas resultantes de 3 a 124,14 m na grelha completa. Valores ilustrativos, impróprios para navegação real.

Os 2948 nós natural=tree e os centros dos contornos 247168260, 210461448 e 1159533444 vêm dos extratos OSM locais. As árvores, torres, coberturas inclinadas e dimensões são representações procedurais. São Bento tem marcador e edifício genérico. A vegetação e as torres decorativas não possuem colisores individuais.

## Pormenores da fase 3.1
A posição dos candeeiros e do lancil na marginal deriva do eixo da rua de partida no OSM. O espaçamento, as formas e as cores são ilustrativos. A calçada, o granito, o padrão de azulejo e os reflexos do rio são gerados no motor sem texturas externas. O lancil e os candeeiros são decorativos e não introduzem obstáculos físicos.

## Trânsito da fase 4
A partir dos mesmos extratos OSM, NetworkX seleciona 12 ciclos simples entre 240 e 1300 m e exporta traffic.json. A seleção considera sentidos explícitos e exclui túneis e acessos privados. Não verifica todas as restrições de circulação ou viragem. O 13.º percurso usa um vaivém com curvas de retorno na avenida de partida, via OSM 112516904 com acesso automóvel condicionado. A circulação, os tempos, a passadeira e os sinais locais são fictícios.

## Fase 4.1 — Distribuição urbana
scripts/districts.py deriva districts.json dos mesmos extratos OSM da fase 4. Calcula troços laterais, recorta interseções com as faixas aproximadas e evita edifícios e água. Os 3 219 percursos, 2 481 candeeiros adicionais, 321 estacionamentos e 66 circuitos adicionais são propostas procedurais. Os circuitos de ida e volta usam vias de dois sentidos e curvas de retorno fictícias. Não representam regras locais nem posições reais de equipamento urbano.

Na verificação com STRtree do extrato atual, a maior distância de um vértice das vias a um percurso pedonal foi 96,1 m e a um candeeiro foi 95,8 m. A maior distância a um circuito ou lugar ocupado foi 191,2 m. São distâncias em planta, sem garantia de visibilidade ou de veículos em movimento em cada rua.

## Versão 04.3 · 20 de dezembro de 2026
A consulta [CKAN package_list](https://dadosabertos.cm-porto.pt/api/3/action/package_list) identificou o [inventário de arvoredo municipal](https://dadosabertos.cm-porto.pt/api/3/action/package_show?id=identificacao-e-caracterizacao-do-arvoredo-do-municipio-do-porto). A ficha indica Creative Commons CCZero e alteração de metadados em 1 de outubro de 2026. O [GeoJSON](https://dadosabertos.cm-porto.pt/dataset/7177befc-9e19-11f1-84ed-6abdb6d5cf34/resource/d0a25fb0-b28d-44d3-b0a6-a77fa63c4264/download/identificacao-e-caracterizacao-do-arvoredo-do-municipio-do-porto_geojson.geojson) contém 71 634 registos. scripts/porto_detail.py recorta e projeta as coordenadas, classifica algumas espécies por género e mantém 2 015 posições únicas. Descarta pontos OSM a menos de 3 m de um municipal. Resultado de 4 302 posições, incluindo 2 287 OSM. A deduplicação é aproximada e o tamanho das copas é ilustrativo.

Nomes das ruas e 853 polígonos de zonas verdes provêm do extrato OSM existente. Incluem relvados, jardins, parques e bosques, não correspondem a 853 parques distintos.

A fachada ocidental da estação usa o contorno OSM 1159533444 e interpretação dos [desenhos históricos da Universidade do Porto](https://fims.up.pt/ficheiros/MemoriasConferencia_JorgeColaco_lowres.pdf#page=44). Os relógios, materiais e vãos são aproximações. O destino GPS fica junto à entrada ocidental. Não foram copiadas imagens ou modelos. O [LiDAR DGT](https://www.dgterritorio.gov.pt/descarregamento-de-dados-lidar-de-portugal-continental) foi consultado mas não integrado. O terreno continua a usar Copernicus GLO-30.
