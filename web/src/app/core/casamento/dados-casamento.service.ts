import { Injectable, computed, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Casamento } from '../models/api.model';
import { DadosCasamento } from '../models/dados-casamento.model';
import { hojeIso } from '../parcelas/vencimentos.util';
import { CasamentoService } from './casamento.service';

// Visão do casamento para as telas, em cima do CasamentoService (que fala com a API).
// O casamentoGuard já carrega o casamento antes de abrir qualquer tela logada, então aqui não há
// nova chamada de leitura: só traduzimos os nomes da API (dataPrevista, orcamentoTotal...) para os
// que as telas usam e, em salvar(), mandamos o PUT /casamento.
const VAZIO: DadosCasamento = {
  nomeNoivo1: '',
  nomeNoivo2: '',
  data: hojeIso(), // evita datas inválidas (NaN) se, por falha de rede, o casamento não carregou
  localNome: '',
  cidade: '',
  orcamento: 0,
};

function paraDados(c: Casamento): DadosCasamento {
  return {
    nomeNoivo1: c.nomeNoivo1,
    nomeNoivo2: c.nomeNoivo2,
    data: c.dataPrevista,
    localNome: c.localNome ?? '',
    cidade: c.cidade ?? '',
    orcamento: c.orcamentoTotal,
  };
}

@Injectable({ providedIn: 'root' })
export class DadosCasamentoService {
  private readonly api = inject(CasamentoService);

  /** Dados atuais; muda sozinho quando salvar() termina. */
  readonly casamento = computed<DadosCasamento>(() => {
    const atual = this.api.casamento();
    return atual ? paraDados(atual) : VAZIO;
  });

  /** PUT /casamento. O signal do CasamentoService é atualizado ao concluir, e todas as telas acompanham. */
  salvar(novos: DadosCasamento): Observable<DadosCasamento> {
    return this.api
      .atualizar({
        nomeNoivo1: novos.nomeNoivo1.trim(),
        nomeNoivo2: novos.nomeNoivo2.trim(),
        dataPrevista: novos.data,
        localNome: novos.localNome.trim() || null,
        cidade: novos.cidade.trim() || null,
        orcamentoTotal: novos.orcamento,
      })
      .pipe(map(paraDados));
  }
}
