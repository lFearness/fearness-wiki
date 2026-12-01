// Textos dos quadrantes. 'highlight' indica qual expressão de destaque o layout aplica:
// 0/ausente = padrão (KR), "KV" = vontade/obsessão, "KP" = poder.
// Formato de cada item: [título, resumo, corpo HTML, imagem?, destaque?]
export const quadrants = {
 "q0": [
  [
   "Personalidade",
   "Solitário, sereno e sem propósito.",
   "Fearness é pouco comunicativo, sereno e indiferente à maior parte do que acontece ao seu redor. Não tem uma ambição que organize sua existência e segue seu caminho sem precisar de um sentido maior.<br><br>Encontra conforto na solidão, que não é sofrimento nem ressentimento. Pode criar vínculos e cooperar, mas não depende da companhia ou do reconhecimento alheio.<br><br>Não ter propósito não é ser incapaz de desejar: diante de situações específicas, ele pode desenvolver desejos intensos, ainda que sem direção permanente."
  ],
  [
   "Vencer para não perder",
   "Uma direção imediata que surge na luta.",
   "Fearness tem uma obsessão em vencer para não ser derrotado. Ela não é ambição constante nem busca por glória, reconhecimento ou superioridade: aparece com intensidade diante de uma luta.<br><br>A dificuldade do combate e a proximidade da derrota intensificam sua concentração e despertam uma fúria contida. Quando a derrota se impõe, nasce em Fearness um ódio profundo contra si mesmo, alimentado pelo sentimento de sua própria incapacidade. Ele não precisa entender por que perder lhe é tão intolerável, nem ter uma justificativa proporcional aos sacrifícios que aceita fazer.<br><br>A obsessão não preenche sua ausência de propósito: só oferece uma direção imediata, poderosa o bastante para conduzi-lo.",
   0,
   "KV"
  ],
  [
   "Jornada de autodestruição",
   "Vitórias que não preenchem nada.",
   "Sua trajetória não é de superação ou realização. Sua força evolui e suas vitórias podem ser gloriosas para a obra, mas não lhe dão satisfação duradoura nem um sentido para existir.<br><br>Vencer apenas permite que ele continue perseguindo a mesma obsessão, o que consome progressivamente sua integridade. Ele não deseja a própria destruição nem procura a morte: a autodestruição nasce da disposição de sacrificar cada vez mais para não ser derrotado.<br><br>O que parece uma conquista extraordinária é, para ele, só mais um passo em uma jornada sem destino."
  ]
 ],
 "q1": [
  [
   "Anulação",
   "O contato direto permite a anulação parcial ou integral de um poder manifestado.",
   "A anulação ocorre mediante o contato direto com um poder manifestado externamente.<br><br>Fearness controla a extensão da anulação. Pode anular parcialmente uma manifestação para preservar a estabilidade do reservatório, deixando a parcela restante ativa, ou ultrapassar sua capacidade de armazenamento estável ao concluir uma absorção. A instabilidade resultante desencadeia a Sobrecarga e interrompe as funções de anulação e absorção.",
   0,
   "KP"
  ],
  [
   "Absorção",
   "A energia anulada vira reserva.",
   "A energia correspondente ao poder anulado é absorvida e convertida em uma reserva temporária.<br><br>A capacidade convencional representa o limite de armazenamento estável. A quantidade acumulada define o potencial de conversão, e a energia absorvida acima desse limite desencadeia a Sobrecarga.",
   0,
   "KP"
  ],
  [
   "Conversão",
   "Energia vira aprimoramento físico e motor.",
   "A energia armazenada é convertida instantaneamente em aprimoramentos físicos e motores, distribuídos entre força bruta, velocidade, tempo de reação, resistência, aceleração e outras funções.<br><br>Quanto mais energia em uma ação, maior seu potencial, dentro da reserva disponível. Fearness controla a intensidade e a duração dos aprimoramentos conforme a quantidade de energia disponível e sua distribuição durante o combate.",
   0,
   "KP"
  ],
  [
   "Dissipação (Reset)",
   "Gastar energia libera espaço.",
   "Fearness utiliza a energia armazenada para intensificar seus movimentos, dissipando a quantidade convertida em desempenho físico e motor.<br><br>Esse processo, o Reset, reduz a quantidade de energia armazenada no reservatório. Fearness controla quanta energia gasta em cada movimento, equilibrando potência e consumo. Em condições estáveis, o espaço liberado permite novas absorções.<br><br>A energia dissipada apresenta uma manifestação energética roxa de aspecto semelhante a um raio, como mostrado na imagem.",
   "assets/img/dissipacao.webp",
   "KP"
  ]
 ],
 "q2": [
  [
   "O que é",
   "A energia ultrapassa o limite estável.",
   "A Sobrecarga ocorre quando a energia acumulada ultrapassa a capacidade de armazenamento estável do reservatório, podendo resultar de uma absorção excessiva ou de absorções sucessivas sem tempo suficiente para dissipar a energia armazenada. A absorção que desencadeia a Sobrecarga é concluída antes da interrupção da anulação e da absorção."
  ],
  [
   "Efeitos",
   "Vazamento instável e danos progressivos.",
   "Durante a Sobrecarga, a instabilidade do reservatório provoca o vazamento passivo e progressivo da energia armazenada até seu esvaziamento completo, causando consequências físicas e metabólicas e danos progressivos ao corpo.<br><br>Fearness mantém a capacidade de converter e dissipar a energia restante. Anulação e absorção ficam indisponíveis. A intensidade dos efeitos acompanha a quantidade de energia armazenada e o esforço empregado por Fearness, diminuindo progressivamente conforme o reservatório se esvazia.<br><br>O reservatório possui uma capacidade máxima de tolerância à Sobrecarga. Ultrapassar a tolerância do organismo pode provocar consequências fatais."
  ],
  [
   "Como termina",
   "Quando a reserva chega a zero.",
   "A Sobrecarga termina quando a reserva chega a zero e o reservatório recupera sua estabilidade. O vazamento passivo esvazia progressivamente a reserva, e Fearness pode acelerar esse processo por meio da dissipação.<br><br>Controlar a dissipação é decisivo para sua sobrevivência e eficiência em combate."
  ]
 ],
 "q3": [
  [
   "Transformação e ativação",
   "Selos removidos + Excedente energético.",
   "A Forsaken Rupture é ativada quando Fearness, com os selos removidos, possui energia acima da capacidade convencional do reservatório. A energia excedente sustenta a transformação, que amplia temporariamente a capacidade de armazenamento por meio de uma reserva adicional.<br><br>A expansão estabiliza o excedente inicial e restabelece a anulação e a absorção. Fearness mantém a reserva convencional e pode acumular e converter mais energia, prolongando seus aprimoramentos e intensificando suas ações."
  ],
  [
   "Sobrecarga na transformação",
   "Um limite próprio, maior que o normal.",
   "A Forsaken Rupture possui um limite de armazenamento estável superior ao convencional. Ao concluir uma absorção que ultrapassa esse limite, a Sobrecarga desestabiliza o reservatório expandido, interrompe a anulação e a absorção e provoca o vazamento progressivo da energia acumulada.<br><br>Ao retornar à capacidade convencional, o excedente que sustenta a transformação se esgota, fazendo a máscara desaparecer e as marcas negras recuarem. A instabilidade energética permanece, mantendo a Sobrecarga ativa até a dissipação completa da reserva."
  ],
  [
   "Consequências e encerramento",
   "Instabilidade metabólica crescente.",
   "A permanência na Forsaken Rupture provoca uma instabilidade metabólica progressiva, decorrente da superação contínua dos limites naturais do organismo. Sua intensidade aumenta conforme o tempo de duração da transformação."
  ]
 ],
 "q0b": [
  [
   "Vestimenta base",
   "Camisa, calça e botas pretas.",
   "Camisa de gola em V, calça larga e botas, usadas sob o sobretudo e o cinto.",
   "assets/img/roupa-base.webp"
  ],
  [
   "Sobretudo",
   "Longo, preto, com bordas brancas.",
   "Faixas brancas verticais, barra pontiaguda, ombreiras hexagonais e gola de pelagem branca sobre os ombros e a nuca.",
   "assets/img/casaco-gola.webp"
  ],
  [
   "Acessório de obsidiana",
   "Acessório na região do peitoral.",
   "Ornamentos negros em forma de dragão, com bordas prateadas e um olho branco, junto à gola.",
   "assets/img/acessorio-obsidiana.webp"
  ],
  [
   "Selos",
   "Faixas negras nos antebraços.",
   "Faixas negras que restringem a Forsaken Rupture e sua capacidade adicional de armazenamento. Na transformação, os braços apresentam marcas negras brilhantes.",
   "assets/img/selos-antebraco.webp?v=seal4"
  ],
  [
   "Cinto",
   "Largo e preto.",
   "Separa o sobretudo da calça, entre as faixas brancas que descem pelas laterais.",
   "assets/img/cinto.webp"
  ],
  [
   "Botas e enfaixados",
   "Fivela e canelas enfaixadas.",
   "Solas grossas, fivelas nos tornozelos e canelas enfaixadas no padrão dos antebraços.",
   "assets/img/botas.webp"
  ]
 ],
 "q3b": [
  [
   "Máscara óssea",
   "Crânio com grandes chifres.",
   "A máscara esquelética, com grandes chifres segmentados, cobre o rosto de Fearness e reproduz características do rosto da entidade derrotada na estrutura ritualística. Sua materialização é uma expressão temporária da constituição parcialmente assimilada, não a presença de outra consciência.<br><br>Os olhos da máscara acompanham as condições energéticas da transformação. Em Reserva, os orifícios escuros apresentam luminosidade roxa e efeitos flamejantes internos; na Sobrecarga, os olhos tornam-se brancos, contornados por brilho roxo, enquanto a pele visível assume uma aparência sombreada.<br><br>A máscara permanece materializada enquanto a Forsaken Rupture está ativa e desaparece quando a transformação é encerrada.",
   "assets/img/mascara-ossea.webp"
  ],
  [
   "Marcas negras",
   "Surgem por todo o corpo.",
   "As marcas negras se distribuem pelos braços, ombros, peitoral, abdômen, coxas, pernas, pescoço e rosto. Nos braços, estendem-se das mãos aos ombros; no rosto, apresentam linhas verticais que partem da região dos olhos. Assim como a máscara, são manifestações da constituição da entidade parcialmente integrada a Fearness.<br><br>As marcas não são os enfaixados utilizados como selos. Os enfaixados contêm a manifestação da constituição assimilada, enquanto as marcas surgem no corpo durante a Forsaken Rupture, quando os selos estão removidos e existe excedente energético.<br><br>Seu aparecimento não representa uma continuação do ritual: a assimilação foi interrompida na estrutura subterrânea. As marcas são temporárias e recuam com o encerramento da transformação.",
   "assets/img/marcas-negras.webp"
  ],
  [
   "Manifestação sombria",
   "Características sombrias da entidade.",
   "Durante a Forsaken Rupture, as manifestações energéticas de Forsaken incorporam características da constituição da entidade assimilada, adquirindo uma aparência sombria. A alteração visual também se reflete na energia dissipada durante a utilização do poder.<br><br>Essa aparência não representa um novo poder nem uma fonte de energia independente. A anulação, a absorção, a conversão e a dissipação continuam sendo as funções originais de Forsaken, submetidas às condições de estabilidade do reservatório.<br><br>O que se modifica é a capacidade de armazenamento estável enquanto a transformação é sustentada pelo excedente energético. Encerrada a Rupture, suas características visuais deixam de se manifestar.",
   "assets/img/manifestacao-sombria.webp"
  ]
 ],
 "qor": [
  [
   "Origem da Forsaken Rupture",
   "O ritual subterrâneo e a assimilação interrompida.",
   "Em uma antiga estrutura ritualística subterrânea, Fearness encontrou uma entidade aprisionada por extensas faixas negras. Capaz de ultrapassar seus limites naturais, a criatura representava uma ameaça crescente. Após um confronto quase fatal, Fearness conseguiu derrotá-la utilizando suas próprias capacidades.<br><br>Com a derrota, o ritual iniciou a assimilação da constituição da entidade, transformando progressivamente Fearness. Em meio à dor extrema, ele interrompeu o processo ao agarrar as faixas negras, que posteriormente se tornariam seus selos. Fora da estrutura, a assimilação cessou definitivamente, mantendo apenas parte da constituição da entidade integrada a ele.<br><br>Essa integração parcial deu origem à Forsaken Rupture, permitindo que Fearness ultrapasse temporariamente sua capacidade convencional de armazenamento energético."
  ]
 ],
 "qib": [
  [
   "Informações base",
   "",
   "<div class=\"ibr\"><span>Idade</span><b>20 anos</b></div><div class=\"ibr\"><span>Sexo</span><b>Masculino</b></div><div class=\"ibr\"><span>Altura</span><b>1,77 m (177 cm)</b></div>"
  ]
 ]
};
