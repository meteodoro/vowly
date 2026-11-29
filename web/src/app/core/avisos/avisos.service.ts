import { Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import {catchError, filter, forkJoin, of, switchMap} from 'rxjs';
import { formatarHora } from '../agenda/agenda.util';
import { CompromissosService } from '../agenda/compromissos.service';
import { Compromisso } from '../models/compromisso.model';
import { Parcela } from '../models/parcela.model';
import { Tarefa } from '../models/tarefa.model';
import { ParcelasService } from '../parcelas/parcelas.service';
import { hojeIso, somarDias, statusDaParcela } from '../parcelas/vencimentos.util';
import { PreferenciasService } from '../perfil/preferencias.service';
import { TarefasService } from '../tarefas/tarefas.service';
import { rotuloDoPrazo, situacaoDaTarefa } from '../tarefas/tarefas.util';
import { AssinaturaService } from '../assinatura/assinatura.service';

export interface Aviso {
  tipo: 'parcela' | 'compromisso' | 'tarefa';
  titulo: string;
  detalhe: string;
  /** Cor do marcador (hexadecimal). */
  cor: string;
  rota: string;
}

/** Quantos dias à frente os compromissos aparecem nos avisos. */
const DIAS_AVISO_COMPROMISSO = 7;

const COR_ATRASADA = '#D98F86';
const COR_A_VENCER = '#BB8B44';

// Fonte única dos avisos do sininho. Usado por <app-avisos-campainha>, que aparece
// na barra do celular e no cabeçalho da tela inicial.
@Injectable({ providedIn: 'root' })
export class AvisosService {
  private readonly router = inject(Router);
  private readonly parcelasService = inject(ParcelasService);
  private readonly compromissosService = inject(CompromissosService);
  private readonly tarefasService = inject(TarefasService);
  private readonly preferencias = inject(PreferenciasService);
  private readonly assinaturaService = inject(AssinaturaService);

  private readonly parcelasBase = signal<Parcela[]>([]);
  private readonly compromissosBase = signal<Compromisso[]>([]);
  /** Ficam vazias no plano gratuito (a API recusa a consulta do checklist). */
  private readonly tarefasBase = signal<Tarefa[]>([]);

  /** Parcelas atrasadas ou a vencer, compromissos dos próximos dias e tarefas, do mais urgente ao menos. */
  readonly avisos = computed<Aviso[]>(() => {
    const hoje = hojeIso();
    const limite = somarDias(hoje, DIAS_AVISO_COMPROMISSO);

    const deParcelas = this.parcelasBase()
      .filter((p) => !p.paga && ['atrasada', 'a_vencer'].includes(statusDaParcela(p, hoje)))
      .map((p) => ({
        data: p.vencimento,
        aviso: {
          tipo: 'parcela' as const,
          titulo: `${p.descricao} – ${p.numero}ª parcela`,
          detalhe: `${this.moeda(p.valor)} • ${this.quando(p.vencimento, hoje, 'Venceu', 'Vence')}`,
          cor: statusDaParcela(p, hoje) === 'atrasada' ? COR_ATRASADA : COR_A_VENCER,
          rota: '/parcelas',
        },
      }));

    const deCompromissos = this.compromissosBase()
      .filter((c) => !c.concluido && c.data >= hoje && c.data <= limite)
      .map((c) => {
        const hora = formatarHora(c.hora);
        const dia = this.quando(c.data, hoje, '', '');
        return {
          data: c.data,
          aviso: {
            tipo: 'compromisso' as const,
            titulo: c.titulo,
            detalhe: hora ? `${dia} às ${hora}` : dia,
            cor: COR_A_VENCER,
            rota: '/agenda',
          },
        };
      });

    const deTarefas = this.tarefasBase()
      .filter((t) => ['atrasada', 'proxima'].includes(situacaoDaTarefa(t, hoje)))
      .map((t) => ({
        data: t.prazo ?? hoje,
        aviso: {
          tipo: 'tarefa' as const,
          titulo: t.titulo,
          detalhe: `${rotuloDoPrazo(t.prazo ?? hoje, hoje)}${t.responsavel ? ' • ' + t.responsavel : ''}`,
          cor: situacaoDaTarefa(t, hoje) === 'atrasada' ? COR_ATRASADA : '#E6C579',
          rota: '/tarefas',
        },
      }));

    // O que a pessoa desligou em Configurações > Avisos não aparece no sininho.
    const preferencias = this.preferencias.avisos();

    return [
      ...(preferencias.parcelas ? deParcelas : []),
      ...(preferencias.compromissos ? deCompromissos : []),
      ...(preferencias.tarefas ? deTarefas : []),
    ]
      .sort((a, b) => a.data.localeCompare(b.data))
      .map((item) => item.aviso);
  });

  constructor() {
    this.recarregar();
    // Atualiza ao trocar de tela (ex.: depois de pagar uma parcela).
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe(() => this.recarregar());
  }

  recarregar(): void {
    this.preferencias.garantirCarregadas();
    forkJoin({
      parcelas: this.parcelasService.listar(),
      compromissos: this.compromissosService.listar(),
      // Checklist é Premium: no plano gratuito nem consulta (evita um 403 a cada navegação)
      tarefas: this.assinaturaService.obter().pipe(
        switchMap((assinatura) =>
          assinatura.plano === 'premium' ? this.tarefasService.listar() : of([] as Tarefa[]),
        ),
        catchError(() => of([] as Tarefa[])),
      ),
    }).subscribe({
      next: ({ parcelas, compromissos, tarefas }) => {
        this.parcelasBase.set(parcelas);
        this.compromissosBase.set(compromissos);
        this.tarefasBase.set(tarefas);
      },
      error: () => {
        /* aviso é secundário: falha silenciosa */
      },
    });
  }

  private moeda(valor: number): string {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);
  }

  /** "hoje", "amanhã", "há 3 dias", "em 2 dias". */
  private quando(iso: string, hoje: string, prefixoPassado: string, prefixoFuturo: string): string {
    const dias = Math.round(
      (new Date(iso + 'T00:00:00').getTime() - new Date(hoje + 'T00:00:00').getTime()) / 86_400_000,
    );
    const texto =
      dias === 0 ? 'hoje'
        : dias === 1 ? 'amanhã'
          : dias === -1 ? 'ontem'
            : dias < 0 ? `há ${-dias} dias`
              : `em ${dias} dias`;
    const prefixo = dias < 0 ? prefixoPassado : prefixoFuturo;
    return prefixo ? `${prefixo} ${texto}` : texto.charAt(0).toUpperCase() + texto.slice(1);
  }
}
