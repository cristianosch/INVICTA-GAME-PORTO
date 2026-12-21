# Arquitetura
scripts/build_world.py exporta JSON estático em metros, X este, Y altura e Z sul. manifest.json inclui água e vias que alimentam a cena e a planta. O worker Comlink consulta IndexedDB por URL e data. O ciclo em main.ts solicita setores de 256 m numa vizinhança 3×3 ou 5×5 em Ultra. World.ts junta fachadas por material, instancia portas e janelas próximas e remove malhas e colisores ao sair. Vehicle.ts separa representação e controlo. Rapier avança em passos de 1/60 s com acumulação limitada a 100 ms por frame.

Na fase 2, Player.ts usa uma cápsula dinâmica Rapier e animações articulares procedurais. main.ts ativa apenas o corpo da personagem ou o carro escolhido, mantendo os carros estacionados como corpos fixos. Ao sair, verifica se há espaço para a cápsula dos dois lados. O salto compara a base da cápsula com a altura interpolada do terreno.

## Relevo
scripts/terrain.py usa Rasterio para reprojetar o DSM para PT-TM06. porto.bin guarda 231 × 231 inteiros de 16 bits little-endian em centímetros, de oeste para este e norte para sul, com origem local (-1250, -850) e espaçamento de 10 m. Terrain.ts partilha os vértices e índices entre Three.js e Rapier. A consulta de altura interpola cada triângulo do plano. As vias são máscaras por canal numa textura de 4096 px. Os veículos inclinam-se visualmente segundo o gradiente local e mantêm o colisor vertical. A grelha é específica do Porto.

## Fase 3.1
Visibility.ts preserva uma cópia das transformações e cores das instâncias. Ao mudar de qualidade ou percorrer 12 m, compacta no início dos buffers as instâncias próximas e invalida a esfera de visibilidade. Os raios em metros são 65/115/165/220 para portas e janelas e 170/310/420/550 para árvores. A seleção reduz o trabalho da GPU em troca de memória adicional na CPU.

Vehicle.ts agrupa a carroçaria e as duas portas em três malhas com cores por vértice. A sombra continua separada. Cada porta mantém o seu eixo de rotação. Facade.ts usa coordenadas em metros para gerar o revestimento. As ondas do Douro usam o tempo de simulação visual e param em pausa.

## Fase 4
Traffic.ts avança a 60 passos por segundo de simulação. Os veículos usam corpos cinemáticos Rapier. A distância ao veículo da frente, os obstáculos controlados pelo jogador e a fase do semáforo condicionam a velocidade. Os automóveis, peões e semáforos partilham dois conjuntos de instâncias. Apenas o trânsito num raio de 210 m é desenhado. A simulação dos circuitos continua fora de vista.

Clock.ts calcula a luz diurna. O céu, os candeeiros, algumas janelas e o foco do veículo ativo seguem essa intensidade. Sound.ts inicia o Web Audio após Jogar e sintetiza motor, vento e ruído de trânsito sem gravações externas.

## Fase 4.1
A cidade carrega districts.json com o mapa. A cada 20 metros reavalia os circuitos com carros a menos de 275 m e os percursos pedonais próximos. Os circuitos distantes ficam suspensos. Até 105 pessoas próximas são desenhadas em simultâneo. Os candeeiros e as varandas usam instâncias com seleção por distância. Os postes e peões continuam sem colisores. Os carros estacionados têm colisores fixos.

Conversation.ts cria os diálogos locais e conserva um destino por sessão. O jogo suspende os passos de física no diálogo. Um raio Rapier verifica obstáculos fixos antes de permitir conversar. Os acenos são animações breves e a buzina usa o mesmo volume dos restantes sons.

## GPS e impactos
GPS.ts constrói um grafo bidirecional dos vértices partilhados. Projeta os extremos em segmentos da mesma componente e aplica A* com distância euclidiana. Atualiza após 4 m ou mudança de destino. Uma faixa com amostras a cada 1,5 m acompanha o terreno. Se não houver ligação próxima, a interface avisa. Inclui vias pedonais, não calcula trânsito nem restrições de viragem.

Impact.ts usa a caixa orientada dos veículos em movimento contra os peões da simulação visual próxima. Os peões observados são atualizados por frame, com verificação de contacto por passo de física. A animação depende da velocidade e termina com o regresso ao percurso. A queda é procedural, sem simulação individual dos ossos nem resolução completa de obstáculos. A personagem controlada pelo jogador mantém a cápsula Rapier.

## Recuperação de veículos
Recovery.ts valida a orientação antes de rodar o corpo no Rapier, reservando 4,5 cm de margem horizontal. A marcha-atrás mantém-se disponível quando a rotação é rejeitada. O teste de saída usa a cápsula do jogador e um raio para rejeitar posições do outro lado de uma parede.

A recuperação manual com U procura pontos dos eixos das ruas entre 5 e 90 m. Privilegia ruas largas e orientação semelhante, verifica colisões, cobertura de edifícios, água, setores carregados e espaço para sair. O veículo é alinhado com a rua, com velocidade inicial nula. R continua a ser a alternativa para zonas sem espaço.
