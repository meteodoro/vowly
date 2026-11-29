// Contratos da API de documentos de fornecedor (JSON em camelCase). O tipo chega como texto.
export type TipoDocumentoApi = 'Contrato' | 'Orcamento' | 'Outro';

export interface DocumentoApi {
  id: number;
  fornecedorId: number;
  /** Nome original do arquivo. */
  nome: string;
  tipo: TipoDocumentoApi;
  /** Tamanho em bytes. */
  tamanho: number;
  /** Data e hora do envio em UTC (ISO 8601). */
  criadoEm: string;
}
