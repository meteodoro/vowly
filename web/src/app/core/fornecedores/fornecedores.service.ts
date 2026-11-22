import { Injectable, inject } from '@angular/core';
import { Observable, map, of, switchMap, throwError } from 'rxjs';
import { AssinaturaService } from '../assinatura/assinatura.service';
import { Despesa, NovaDespesa } from '../models/despesa.model';
import { DadosFornecedor, Fornecedor } from '../models/fornecedor.model';
import { DespesasService } from '../despesas/despesas.service';

// Dados de exemplo. TODO: trocar pelas chamadas HttpClient quando a API estiver pronta
// (GET/POST /fornecedores e PUT/DELETE /fornecedores/{id}). A API também precisa recusar
// (403) quem não é Premium: esconder a tela no Angular não protege os dados.
const EXEMPLOS: Fornecedor[] = [
  { id: 1, nome: 'Buffet Bella Ve', categoria: 'Buffet', status: 'cotando', contato: 'Camila', telefone: '(47) 99999-1234', email: 'contato@bellave.com.br', observacoes: 'Degustação marcada.', valorOrcado: 18500, condicoesPagamento: '30% de entrada + 6x sem juros', pros: ['Cardápio completo', 'Equipe própria de garçons', 'Local já incluso'], contras: ['Mais caro', 'Prazo de cancelamento curto'] },
  { id: 2, nome: 'Buffet Sabor & Arte', categoria: 'Buffet', status: 'cotando', contato: 'Rodrigo', telefone: '(47) 98888-7766', email: null, observacoes: null, valorOrcado: 15200, condicoesPagamento: '50% de entrada + saldo na semana do evento', pros: ['Melhor preço', 'Bolo incluso'], contras: ['Cardápio mais simples', 'Garçons cobrados à parte'] },
  { id: 3, nome: 'Ateliê Flor & Cia', categoria: 'Decoração', status: 'contratado', contato: 'Renata', telefone: '(47) 98888-4321', email: null, observacoes: 'Flores do altar e centros de mesa.', valorOrcado: 7800, condicoesPagamento: null, pros: [], contras: [] },
  { id: 4, nome: 'Lume Fotografia', categoria: 'Fotografia', status: 'cotando', contato: 'Bruno', telefone: '(47) 97777-5678', email: 'bruno@lume.foto', observacoes: 'Pediu o orçamento do pacote completo.', valorOrcado: 6200, condicoesPagamento: '3x no cartão', pros: ['Álbum incluso'], contras: ['Entrega das fotos em 60 dias'] },
  { id: 5, nome: 'Foto Encanto', categoria: 'Fotografia', status: 'cotando', contato: null, telefone: '(47) 96666-9988', email: null, observacoes: null, valorOrcado: null, condicoesPagamento: null, pros: [], contras: [] },
  { id: 6, nome: 'Atelier Noivas', categoria: 'Vestido', status: 'contratado', contato: null, telefone: '(47) 3333-2211', email: null, observacoes: null, valorOrcado: 4300, condicoesPagamento: null, pros: [], contras: [] },
];

export interface ResultadoContratacao {
  escolhido: Fornecedor;
  descartado: Fornecedor | null;
  despesa: Despesa;
}

const copiar = (f: Fornecedor): Fornecedor => ({ ...f, pros: [...f.pros], contras: [...f.contras] });

@Injectable({ providedIn: 'root' })
export class FornecedoresService {
  private readonly assinaturaService = inject(AssinaturaService);
  private readonly despesasService = inject(DespesasService);
  private readonly banco: Fornecedor[] = EXEMPLOS.map(copiar);
  private proximoId = 100;

  listar(): Observable<Fornecedor[]> {
    return this.somentePremium(() => of(this.banco.map(copiar)));
  }

  criar(dados: DadosFornecedor): Observable<Fornecedor> {
    return this.somentePremium(() => {
      const novo: Fornecedor = copiar({ id: this.proximoId++, ...dados, nome: dados.nome.trim() });
      this.banco.push(novo);
      return of(copiar(novo));
    });
  }

  atualizar(id: number, dados: DadosFornecedor): Observable<Fornecedor> {
    return this.somentePremium(() => {
      const atual = this.banco.find((f) => f.id === id);
      if (!atual) return throwError(() => new Error('Fornecedor não encontrado.'));

      Object.assign(atual, { ...dados, nome: dados.nome.trim(), pros: [...dados.pros], contras: [...dados.contras] });
      return of(copiar(atual));
    });
  }

  excluir(id: number): Observable<void> {
    return this.somentePremium(() => {
      const indice = this.banco.findIndex((f) => f.id === id);
      if (indice < 0) return throwError(() => new Error('Fornecedor não encontrado.'));

      this.banco.splice(indice, 1);
      return of(undefined);
    });
  }

  /**
   * Contrata o fornecedor escolhido na comparação: ele vira "contratado", o outro vira "descartado"
   * e a despesa é criada. TODO: na API isto deve ser um único endpoint (ex.: POST /fornecedores/{id}/contratar),
   * numa só transação, para nunca ficar com a despesa criada e os fornecedores sem atualizar (ou o contrário).
   */
  contratar(escolhidoId: number, descartadoId: number | null, despesa: NovaDespesa): Observable<ResultadoContratacao> {
    return this.somentePremium(() => {
      const escolhido = this.banco.find((f) => f.id === escolhidoId);
      const descartado = descartadoId === null ? null : (this.banco.find((f) => f.id === descartadoId) ?? null);
      if (!escolhido || (descartadoId !== null && !descartado)) {
        return throwError(() => new Error('Fornecedor não encontrado.'));
      }

      return this.despesasService.criar(despesa).pipe(
        map((criada) => {
          escolhido.status = 'contratado';
          if (descartado) descartado.status = 'descartado';
          return { escolhido: copiar(escolhido), descartado: descartado ? copiar(descartado) : null, despesa: criada };
        }),
      );
    });
  }

  /** Simula a recusa (403) que a API deve dar a quem está no plano gratuito. */
  private somentePremium<T>(operacao: () => Observable<T>): Observable<T> {
    return this.assinaturaService.obter().pipe(
      map((assinatura) => assinatura.plano === 'premium'),
      switchMap((premium) =>
        premium ? operacao() : throwError(() => new Error('Fornecedores é um recurso do plano Premium.')),
      ),
    );
  }
}
