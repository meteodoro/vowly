import { Injectable, inject } from '@angular/core';
import { Observable, map, of, switchMap, throwError } from 'rxjs';
import { AssinaturaService } from '../assinatura/assinatura.service';
import { DocumentoFornecedor, EventoUpload, TipoDocumento } from '../models/documento-fornecedor.model';

// Mock em memória: guarda os arquivos enviados enquanto a página não for recarregada.
// TODO: trocar pelas chamadas HttpClient quando a API estiver pronta:
//   GET    /fornecedores/{id}/documentos
//   POST   /fornecedores/{id}/documentos           (multipart/form-data: arquivo + tipo)
//   GET    /fornecedores/{id}/documentos/{docId}   (download, responseType: 'blob')
//   DELETE /fornecedores/{id}/documentos/{docId}
// No upload real, use http.post(url, formData, { reportProgress: true, observe: 'events' })
// e converta HttpEventType.UploadProgress / HttpEventType.Response em EventoUpload.
@Injectable({ providedIn: 'root' })
export class DocumentosService {
  private readonly assinaturaService = inject(AssinaturaService);
  private readonly banco: { documento: DocumentoFornecedor; arquivo: File }[] = [];
  private proximoId = 1;

  listar(fornecedorId: number): Observable<DocumentoFornecedor[]> {
    return this.somentePremium(() =>
      of(
        this.banco
          .filter((item) => item.documento.fornecedorId === fornecedorId)
          .map((item) => ({ ...item.documento }))
          .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)),
      ),
    );
  }

  enviar(fornecedorId: number, arquivo: File, tipo: TipoDocumento): Observable<EventoUpload> {
    return this.somentePremium(
      () =>
        new Observable<EventoUpload>((assinante) => {
          let percentual = 0;
          const intervalo = setInterval(() => {
            percentual += 25;
            if (percentual < 100) {
              assinante.next({ tipo: 'progresso', percentual });
              return;
            }

            clearInterval(intervalo);
            const documento: DocumentoFornecedor = {
              id: this.proximoId++,
              fornecedorId,
              nome: arquivo.name,
              tipo,
              tamanho: arquivo.size,
              criadoEm: new Date().toISOString(),
            };
            this.banco.push({ documento, arquivo });
            assinante.next({ tipo: 'concluido', documento: { ...documento } });
            assinante.complete();
          }, 150);

          return () => clearInterval(intervalo);
        }),
    );
  }

  baixar(documentoId: number): Observable<Blob> {
    return this.somentePremium(() => {
      const item = this.banco.find((i) => i.documento.id === documentoId);
      return item ? of(item.arquivo as Blob) : throwError(() => new Error('Documento não encontrado.'));
    });
  }

  excluir(documentoId: number): Observable<void> {
    return this.somentePremium(() => {
      const indice = this.banco.findIndex((i) => i.documento.id === documentoId);
      if (indice < 0) return throwError(() => new Error('Documento não encontrado.'));

      this.banco.splice(indice, 1);
      return of(undefined);
    });
  }

  /** Simula a recusa (403) que a API deve dar a quem está no plano gratuito. */
  private somentePremium<T>(operacao: () => Observable<T>): Observable<T> {
    return this.assinaturaService.obter().pipe(
      map((assinatura) => assinatura.plano === 'premium'),
      switchMap((premium) =>
        premium ? operacao() : throwError(() => new Error('Documentos é um recurso do plano Premium.')),
      ),
    );
  }
}
