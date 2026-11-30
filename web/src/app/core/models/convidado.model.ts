export type GrupoConvidado = 'Familia' | 'Amigos' | 'Trabalho' | 'Outros';
export type StatusConvite = 'NaoConvidado' | 'Convidado' | 'Confirmado' | 'Recusou';

export interface Convidado {
  id: number;
  nome: string;
  grupo: GrupoConvidado;
  acompanhantes: number;
  status: StatusConvite;
}

export type DadosConvidado = Omit<Convidado, 'id'>;
