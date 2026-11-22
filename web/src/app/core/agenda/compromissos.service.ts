import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API } from '../api/api.config';
import { CompromissoApi, SalvarCompromissoApi } from '../api/compromissos-api.model';
import { Compromisso, DadosCompromisso } from '../models/compromisso.model';

/** A API trabalha em UTC e considera o horário de Brasília (UTC-3, sem horário de verão). */
const DESLOCAMENTO_HORAS = -3;

/** A API exige data e hora. Compromisso sem hora é gravado às 23:59 e volta como "sem hora". */
const HORA_SEM_HORARIO = '23:59';

/** Antecedência padrão do lembrete, em dias (a tela não edita). */
const ANTECEDENCIA_PADRAO = 7;

/** Converte o instante UTC da API em data (aaaa-mm-dd) e hora (HH:mm) de Brasília, sem depender do fuso do navegador. */
function separarDataHora(dataHoraUtc: string): { data: string; hora: string | null } {
  // Sem "Z" ou fuso no texto, o JavaScript entenderia como horário local: força UTC
  const texto = /[zZ]|[+-]\d{2}:\d{2}$/.test(dataHoraUtc) ? dataHoraUtc : `${dataHoraUtc}Z`;
  const brasilia = new Date(new Date(texto).getTime() + DESLOCAMENTO_HORAS * 3_600_000);
  const iso = brasilia.toISOString(); // lido em UTC, já deslocado
  const hora = iso.slice(11, 16);

  return { data: iso.slice(0, 10), hora: hora === HORA_SEM_HORARIO ? null : hora };
}

function paraCompromisso(r: CompromissoApi): Compromisso {
  const { data, hora } = separarDataHora(r.dataHora);
  return {
    id: r.id,
    titulo: r.titulo,
    tipo: r.tipo,
    data,
    hora,
    local: r.local,
    observacoes: r.observacoes,
    concluido: r.status === 'Concluido',
    antecedenciaLembreteDias: r.antecedenciaLembreteDias,
  };
}

@Injectable({ providedIn: 'root' })
export class CompromissosService {
  private readonly http = inject(HttpClient);

  listar(): Observable<Compromisso[]> {
    return this.http
      .get<CompromissoApi[]>(`${API}/compromissos`)
      .pipe(map((lista) => lista.map(paraCompromisso)));
  }

  criar(dados: DadosCompromisso): Observable<Compromisso> {
    const corpo = this.montarCorpo(dados, false, ANTECEDENCIA_PADRAO);
    return this.http.post<CompromissoApi>(`${API}/compromissos`, corpo).pipe(map(paraCompromisso));
  }

  /** Recebe o compromisso atual para manter a situação (concluído) e a antecedência do lembrete. */
  atualizar(atual: Compromisso, dados: DadosCompromisso): Observable<Compromisso> {
    const corpo = this.montarCorpo(dados, atual.concluido, atual.antecedenciaLembreteDias);
    return this.http.put<CompromissoApi>(`${API}/compromissos/${atual.id}`, corpo).pipe(map(paraCompromisso));
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${API}/compromissos/${id}`);
  }

  /** Não há rota só para concluir: a API recebe o compromisso inteiro com o status novo (PUT). */
  definirConclusao(atual: Compromisso, concluido: boolean): Observable<Compromisso> {
    const dados: DadosCompromisso = {
      titulo: atual.titulo,
      tipo: atual.tipo,
      data: atual.data,
      hora: atual.hora,
      local: atual.local,
      observacoes: atual.observacoes,
    };
    const corpo = this.montarCorpo(dados, concluido, atual.antecedenciaLembreteDias);
    return this.http.put<CompromissoApi>(`${API}/compromissos/${atual.id}`, corpo).pipe(map(paraCompromisso));
  }

  private montarCorpo(dados: DadosCompromisso, concluido: boolean, antecedencia: number): SalvarCompromissoApi {
    return {
      titulo: dados.titulo.trim(),
      tipo: dados.tipo,
      dataHora: `${dados.data}T${dados.hora ?? HORA_SEM_HORARIO}:00`,
      local: dados.local,
      observacoes: dados.observacoes,
      status: concluido ? 'Concluido' : 'Pendente',
      antecedenciaLembreteDias: antecedencia,
    };
  }
}
