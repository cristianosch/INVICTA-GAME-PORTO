# Referências visuais do Porto · 21 de dezembro de 2026

## Sé do Porto

Escolher Sé do Porto no menu inicial ou abrir `/?inicio=se`. A tecla P alterna a vista frontal. Esta câmara não interrompe a simulação. O destino no GPS fica no terreiro. O centro original do monumento mantém-se no ficheiro geográfico.

![Sé do Porto no jogo](se.png)

O modelo no eixo da nave e o portal a poente substituem as torres genéricas. A posição foi conferida com o polígono 210461448 do OpenStreetMap (© OpenStreetMap contributors, ODbL) e a ortofoto. Os pormenores das cantarias, ameias, rosácea, vãos, sinos, cúpulas e degraus são estimativas visuais em metros. O modelo usa geometria e materiais procedurais e mantém a colisão do edifício de base. A escadaria é decorativa. Não foi modelado o interior nem corrigida toda a inclinação do terreiro. Cinco árvores do cenário e um candeeiro foram omitidos da frente do portal sem alterar as fontes.

Referências confirmadas do catálogo

- [Fachada da Sé do Porto](https://commons.wikimedia.org/wiki/File:Fachada_da_S%C3%A9_do_Porto.jpg), Béria Lima de Rodríguez, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
- [Catedral de Oporto, Portugal, 2012-05-09, DD 09](https://commons.wikimedia.org/wiki/File:Catedral_de_Oporto,_Portugal,_2012-05-09,_DD_09.JPG), Diego Delso, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

## Painel de desenvolvimento

Com npm run dev, abrir `/?inicio=se&referencias` no navegador local. Comparar a imagem com a fachada, pesquisar pelo nome, filtrar por licença e fonte, abrir o mapa da câmara quando existe GPS e consultar os polígonos sem validação. A cor central pode ser experimentada no granito da Sé. É uma amostra provisória e pode incluir sombras, céu e pessoas. Não se grava no mundo. A vista aérea oferece três resoluções da DGT. As capturas com material de terceiros ficam em `data/imagery/referencias.png` e `data/imagery/ortofoto.png`, apenas para revisão local.

O servidor de desenvolvimento limita o painel a pedidos locais e a uma lista de miniaturas e JSON. A compilação de produção não requer os dados privados. Manter a pasta data fora da distribuição e não expor o servidor de desenvolvimento por proxy. As miniaturas são redimensionadas e convertidas para WebP. O catálogo conserva autoria, URL da licença, página de origem e estado de revisão. As imagens não são automaticamente aprovadas para redistribuição, mesmo quando a licença é aberta. Rever autorizações adicionais, atribuições e partilha pela mesma licença antes de publicar derivados. NC e ND não são importados. Nenhuma imagem da Google foi recolhida.

## Operação offline e resultados

Instalar as dependências em .venv com `.venv/bin/python -m pip install -r requirements.txt`. Os comandos seguintes correm na raiz do projeto.

| Comando npm run | Resultado |
| --- | --- |
| imagery:sources | Consultas de metadados em data/imagery/sources.json |
| imagery:fetch | Amostra Commons, duas imagens por local por omissão. PER_SITE permite aumentar até 20, com limite global de 300 |
| imagery:catalog | Exportação de catalog.sqlite para catalog.json e catalog.geojson |
| imagery:analyze | Análise local, candidaturas a edifícios e missing.json |
| imagery:orthophotos | Quadrículas RGB da DGT com 256, 512 e 1024 píxeis |
| imagery:report | Contagens em report.json |
| imagery:build | Recolha, análise, ortofotos e exportação |

32 imagens distintas para 16 pesquisas, com 22 posições GPS. Os 10 registos sem posição têm geometria nula. Foram recolhidas versões de trabalho e guardados os endereços dos originais. 13 CC BY 2.0, uma CC BY 3.0, duas CC BY-SA 2.0, 10 CC BY-SA 3.0 e cinco CC BY-SA 4.0. As pesquisas são candidaturas. Uma fotografia obtida perto de uma atração pode representar outro objeto. Só as duas da Sé têm confirmação visual. Foram calculadas 19 outras associações provisórias. Nenhuma foi aplicada automaticamente. A consulta de nomes na Wikimedia devolveu erros de sobrecarga, pelo que a recolha também usou categorias e pesquisa geográfica. As coordenadas de pesquisa são aproximações. O filtro espacial exclui coordenadas conhecidas fora de 41.134–41.152 N, 8.625–8.600 O. O catálogo usa SHA-256 e pHash, cache em disco, pedidos sequenciais, pausas, paginação limitada e timeouts.

A análise usa a posição da câmara, orientação quando indicada, distância ao polígono e interseções com edifícios numa linha de visão 2D. Os contornos de janelas e pisos e a cor mediana central são heurísticas de baixa confiança. Os coeficientes são indicativos, sem calibração estatística. Ainda não há classificação automática fiável de materiais, telhados, portas, varandas ou azulejos.

## Serviços

- [Wikimedia Commons](https://www.mediawiki.org/wiki/API:Imageinfo) forneceu as fotografias. A consulta da Wikipédia portuguesa e do [Wikidata](https://www.wikidata.org/wiki/Wikidata:Data_access) devolveu 15 identificadores candidatos incluindo Q1441255. Redirecionamentos ambíguos devem ser revistos. Categorias P373 e imagens P18 são pistas adicionais.
- Direção-Geral do Território, Ortofotos 2025, resolução de 25 cm. [Ficha técnica](https://www.dgterritorio.gov.pt/atividades/cartografia/cartografia-topografica/ortofotos/ortofotos-digitais) e [WMS GetCapabilities](https://cartografia.dgterritorio.gov.pt/wms/ortos2025?service=wms&request=getcapabilities). O pedido experimental ao mapa OGC API falhou. O WMS 1.3.0 GetMap da camada Ortos2025-RGB forneceu quatro quadrículas de 256 m de lado na zona da Sé e de São Bento, 512 × 512 m no total. O servidor entrega EPSG:3763, origem do motor 41.1456 N, 8.611 O. A área restante mantém o terreno procedural.
- As consultas de descoberta trouxeram 20 registos Panoramax, 12 Openverse, sete conjuntos CKAN do Porto, oito materiais ambientCG e 20 nomes de texturas Poly Haven. São metadados, sem incorporação de imagens ou modelos. O Sketchfab não devolveu JSON utilizável. O conector Mapillary só consulta metadados com MAPILLARY_TOKEN no ambiente Python e não foi validado com credenciais. A documentação acessível do KartaView não permitiu validar um endpoint. Flickr e Europeana não foram integrados. Não foram contratados serviços.
