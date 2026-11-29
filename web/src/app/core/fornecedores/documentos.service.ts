import { HttpClient, HttpErrorResponse, HttpEventType } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, filter, from, map, switchMap, throwError } from 'rxjs';
import { API } from '../api/api.config';
import { DocumentoApi, TipoDocumentoApi } from '../api/documentos-api.model';
import { DocumentoFornecedor, EventoUpload, TipoDocumento } from '../models/documento-fornecedor.model';

const TIPO_DO_FRONT: Record<TipoDocumentoApi, TipoDocumento> = {
  Contrato: 'contrato',
  Orcamento: 'orcamento',
  Outro: 'outro',
};

const TIPO_DA_API: Record<TipoDocumento, TipoDocumentoApi> = {
  contrato: 'Contrato',
  orcamento: 'Orcamento',
  outro: 'Outro',
};

function paraDocumento(r: DocumentoApi): DocumentoFornecedor {
  return {
    id: r.id,
    fornecedorId: r.fornecedorId,
    nome: r.nome,
    tipo: TIPO_DO_FRONT[r.tipo],
    tamanho: r.tamanho,
    criadoEm: r.criadoEm,
  };
}

/**
 * Num download (responseType 'blob') o corpo do erro também chega como Blob. Lê o texto e refaz o
 * erro com o JSON, para o mensagemDeErro conseguir mostrar a mensagem da API.
 */
function lerErroDoBlob(erro: unknown): Observable<never> {
  if (!(erro instanceof HttpErrorResponse) || !(erro.error instanceof Blob)) return throwError(() => erro);

  return from(erro.error.text()).pipe(
    switchMap((texto) => {
      let corpo: unknown = null;
      try {
        corpo = JSON.parse(texto);
      } catch {
        /* corpo que não é JSON: segue sem mensagem */
      }
      return throwError(
        () => new HttpErrorResponse({ error: corpo, status: erro.status, statusText: erro.statusText, url: erro.url ?? undefined }),
      );
    }),
  );
}

// Documentos de fornecedores (Premium: a API responde 403 para o plano gratuito). Os arquivos ficam no banco.
@Injectable({ providedIn: 'root' })
export class DocumentosService {
  private readonly http = inject(HttpClient);

  listar(fornecedorId: number): Observable<DocumentoFornecedor[]> {
    return this.http
      .get<DocumentoApi[]>(`${API}/fornecedores/${fornecedorId}/documentos`)
      .pipe(map((lista) => lista.map(paraDocumento)));
  }

  /** multipart/form-data (arquivo + tipo), emitindo o progresso do envio e, no fim, o documento salvo. */
  enviar(fornecedorId: number, arquivo: File, tipo: TipoDocumento): Observable<EventoUpload> {
    const corpo = new FormData();
    corpo.append('arquivo', arquivo, arquivo.name);
    corpo.append('tipo', TIPO_DA_API[tipo]);

    return this.http
      .post<DocumentoApi>(`${API}/fornecedores/${fornecedorId}/documentos`, corpo, {
        reportProgress: true,
        observe: 'events',
      })
      .pipe(
        map((evento): EventoUpload | null => {
          if (evento.type === HttpEventType.UploadProgress) {
            // Segura em 99% até a API confirmar a gravação
            const percentual = evento.total ? Math.min(99, Math.round((evento.loaded * 100) / evento.total)) : 0;
            return { tipo: 'progresso', percentual };
          }
          if (evento.type === HttpEventType.Response && evento.body) {
            return { tipo: 'concluido', documento: paraDocumento(evento.body) };
          }
          return null;
        }),
        filter((evento): evento is EventoUpload => evento !== null),
      );
  }

  /** Baixa pelo HttpClient (com o token); um link direto não levaria o cabeçalho de autorização. */
  baixar(documentoId: number): Observable<Blob> {
    return this.http
      .get(`${API}/documentos/${documentoId}/download`, { responseType: 'blob' })
      .pipe(catchError(lerErroDoBlob));
  }

  excluir(documentoId: number): Observable<void> {
    return this.http.delete<void>(`${API}/documentos/${documentoId}`);
  }
}
