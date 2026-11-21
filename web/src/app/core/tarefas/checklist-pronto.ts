import { IdEtapa } from '../models/tarefa.model';

export interface TarefaModelo {
  titulo: string;
  /** Quantos dias antes do casamento é o prazo; negativo = dias depois do casamento. */
  diasAntes: number;
}

export interface EtapaChecklist {
  id: IdEtapa;
  titulo: string;
  periodo: string;
  tarefas: TarefaModelo[];
}

// Checklist pronto, na ordem em que as etapas acontecem. TODO: se um dia o conteúdo vier da API
// (ou for editável pela equipe), trocar esta constante por uma chamada.
export const ETAPAS: EtapaChecklist[] = [
  {
    id: 'primeiros-passos',
    titulo: 'Primeiros passos',
    periodo: '12 a 10 meses antes',
    tarefas: [
      { titulo: 'Definir a data do casamento (ou duas opções)', diasAntes: 365 },
      { titulo: 'Definir o orçamento total', diasAntes: 355 },
      { titulo: 'Decidir o estilo e o tamanho do casamento (civil, religioso, quantos convidados, dia ou noite)', diasAntes: 345 },
      { titulo: 'Fazer a primeira lista de convidados', diasAntes: 335 },
      { titulo: 'Pesquisar e visitar locais para a cerimônia e a festa', diasAntes: 320 },
      { titulo: 'Decidir se vai contratar assessoria ou cerimonialista', diasAntes: 305 },
    ],
  },
  {
    id: 'contratacoes',
    titulo: 'Contratações principais',
    periodo: '10 a 8 meses antes',
    tarefas: [
      { titulo: 'Fechar o local da cerimônia', diasAntes: 300 },
      { titulo: 'Fechar o local da festa', diasAntes: 290 },
      { titulo: 'Contratar o buffet', diasAntes: 280 },
      { titulo: 'Contratar o fotógrafo e o videomaker', diasAntes: 270 },
      { titulo: 'Contratar a assessoria ou o cerimonialista', diasAntes: 260 },
      { titulo: 'Dar entrada na documentação do casamento civil no cartório', diasAntes: 250 },
    ],
  },
  {
    id: 'visual',
    titulo: 'Visual e estilo',
    periodo: '8 a 6 meses antes',
    tarefas: [
      { titulo: 'Escolher o vestido da noiva', diasAntes: 240 },
      { titulo: 'Escolher o traje do noivo', diasAntes: 230 },
      { titulo: 'Definir os padrinhos e as madrinhas', diasAntes: 220 },
      { titulo: 'Definir a paleta de cores e o estilo da decoração', diasAntes: 210 },
      { titulo: 'Contratar a decoração e as flores', diasAntes: 200 },
      { titulo: 'Contratar a banda ou o DJ', diasAntes: 190 },
    ],
  },
  {
    id: 'detalhes',
    titulo: 'Detalhes da festa',
    periodo: '6 a 4 meses antes',
    tarefas: [
      { titulo: 'Escolher e contratar o bolo e os doces', diasAntes: 180 },
      { titulo: 'Contratar a maquiagem e o cabelo, e marcar o teste', diasAntes: 165 },
      { titulo: 'Escolher as alianças', diasAntes: 150 },
      { titulo: 'Definir os convites e fazer o design', diasAntes: 140 },
      { titulo: 'Definir as lembrancinhas', diasAntes: 130 },
      { titulo: 'Planejar a lua de mel (destino, passagens e hospedagem)', diasAntes: 125 },
    ],
  },
  {
    id: 'convites',
    titulo: 'Convites e confirmações',
    periodo: '4 a 2 meses antes',
    tarefas: [
      { titulo: 'Fechar a lista final de convidados', diasAntes: 115 },
      { titulo: 'Enviar os convites', diasAntes: 105 },
      { titulo: 'Fazer a degustação do cardápio e fechar o menu', diasAntes: 95 },
      { titulo: 'Fazer a prova do vestido e do traje (ajustes)', diasAntes: 85 },
      { titulo: 'Organizar o transporte dos noivos e dos convidados, se necessário', diasAntes: 75 },
      { titulo: 'Planejar o cronograma e o roteiro do dia', diasAntes: 65 },
    ],
  },
  {
    id: 'ultimos',
    titulo: 'Últimos preparativos',
    periodo: '2 meses a 2 semanas antes',
    tarefas: [
      { titulo: 'Confirmar a lista de presentes ou o chá', diasAntes: 55 },
      { titulo: 'Cobrar e acompanhar as confirmações de presença (RSVP)', diasAntes: 45 },
      { titulo: 'Montar o mapa de mesas e a distribuição dos convidados', diasAntes: 30 },
      { titulo: 'Fazer a prova final do vestido, do traje e da maquiagem', diasAntes: 25 },
      { titulo: 'Confirmar todos os fornecedores (data, horário e endereço)', diasAntes: 20 },
      { titulo: 'Fazer o ensaio da cerimônia', diasAntes: 16 },
      { titulo: 'Pagar os saldos pendentes dos fornecedores', diasAntes: 14 },
    ],
  },
  {
    id: 'semana',
    titulo: 'Semana do casamento',
    periodo: 'Na última semana',
    tarefas: [
      { titulo: 'Confirmar os horários finais com cada fornecedor', diasAntes: 7 },
      { titulo: 'Separar as alianças, os documentos e os itens pessoais', diasAntes: 5 },
      { titulo: 'Preparar a mala da lua de mel', diasAntes: 4 },
      { titulo: 'Entregar a lista de músicas e de fotos obrigatórias', diasAntes: 3 },
      { titulo: 'Descansar e cuidar de si', diasAntes: 1 },
    ],
  },
  {
    id: 'depois',
    titulo: 'Depois do casamento',
    periodo: 'Após o grande dia',
    tarefas: [
      { titulo: 'Agradecer os convidados e os fornecedores', diasAntes: -7 },
      { titulo: 'Pegar as fotos e os vídeos', diasAntes: -21 },
      { titulo: 'Providenciar a alteração de nome e de documentos (se houver)', diasAntes: -30 },
      { titulo: 'Fazer a avaliação dos fornecedores', diasAntes: -14 },
    ],
  },
];
