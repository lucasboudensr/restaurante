export type StatusComanda = 'LIVRE' | 'EM_USO' | 'BLOQUEADA';
export interface Comanda {
  id: number;
  numero: number;
  status: StatusComanda;
  versao: number;
  dataCriacao: string;
  dataAtualizacao: string;
}
