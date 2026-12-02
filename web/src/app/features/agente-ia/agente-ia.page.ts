import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { mensagemDeErro } from '../../core/api/erros.util';
import { AssinaturaService } from '../../core/assinatura/assinatura.service';

type Estado = 'desconectado' | 'conectando' | 'conectado';

interface Agente {
  id: string;
  nome: string;
  descricao: string;
}

interface Permissao {
  chave: string;
  rotulo: string;
  descricao: string;
  ativa: boolean;
}

/** Tempo da conexão simulada, só para dar a sensação de "autorizando". */
const TEMPO_CONEXAO_MS = 1800;

// Página ilustrativa: simula a conexão de um agente de IA ao Vowly via MCP.
// Nenhuma requisição é feita; o estado vive só nesta tela.
@Component({
  selector: 'app-agente-ia',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './agente-ia.page.html',
})
export class AgenteIaPage {
  private temporizador?: ReturnType<typeof setTimeout>;

  private readonly assinaturaService = inject(AssinaturaService);

  protected readonly premium = signal(false);
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.temporizador));

    this.assinaturaService.obter().subscribe({
      next: (assinatura) => {
        this.premium.set(assinatura.plano === 'premium');
        this.carregando.set(false);
      },
      error: (erro: unknown) => {
        this.erro.set(mensagemDeErro(erro));
        this.carregando.set(false);
      },
    });
  }

  protected readonly agentes: Agente[] = [
    { id: 'claude', nome: 'Claude', descricao: 'Assistente da Anthropic' },
    { id: 'chatgpt', nome: 'ChatGPT', descricao: 'Assistente da OpenAI' },
    { id: 'outro', nome: 'Outro agente', descricao: 'Qualquer cliente compatível com MCP' },
  ];

  protected readonly exemplos: string[] = [
    'Quanto ainda falta pagar este mês?',
    'Marque a prova do vestido para sexta às 15h.',
    'Quais convidados ainda não receberam o convite?',
    'Quais tarefas do checklist estão atrasadas?',
    'Resuma o que vence nos próximos 7 dias.',
  ];

  protected readonly estado = signal<Estado>('desconectado');
  protected readonly agenteId = signal('claude');

  protected readonly permissoes = signal<Permissao[]>([
    { chave: 'despesas', rotulo: 'Despesas e parcelas', descricao: 'Consultar valores, vencimentos e o que já foi pago.', ativa: true },
    { chave: 'agenda', rotulo: 'Agenda', descricao: 'Ver e criar compromissos do casamento.', ativa: true },
    { chave: 'convidados', rotulo: 'Convidados', descricao: 'Consultar a lista e o status dos convites.', ativa: true },
    { chave: 'checklist', rotulo: 'Checklist de tarefas', descricao: 'Ver prazos e marcar tarefas como concluídas.', ativa: false },
  ]);

  protected readonly agente = computed(() => this.agentes.find((a) => a.id === this.agenteId()) ?? this.agentes[0]);
  protected readonly ativas = computed(() => this.permissoes().filter((p) => p.ativa).length);

  protected escolherAgente(id: string): void {
    if (this.estado() !== 'desconectado') return;
    this.agenteId.set(id);
  }

  protected conectar(): void {
    if (this.estado() !== 'desconectado') return;
    this.estado.set('conectando');
    this.temporizador = setTimeout(() => this.estado.set('conectado'), TEMPO_CONEXAO_MS);
  }

  protected desconectar(): void {
    clearTimeout(this.temporizador);
    this.estado.set('desconectado');
  }

  protected alternarPermissao(chave: string): void {
    this.permissoes.update((lista) => lista.map((p) => (p.chave === chave ? { ...p, ativa: !p.ativa } : p)));
  }

  protected rotuloEstado(): string {
    switch (this.estado()) {
      case 'conectado':
        return 'Conectado';
      case 'conectando':
        return 'Conectando...';
      default:
        return 'Não conectado';
    }
  }

  protected classeEstado(): string {
    switch (this.estado()) {
      case 'conectado':
        return 'bg-[#A7B88F]/30 text-[#5F7048]';
      case 'conectando':
        return 'bg-[#E6C579]/35 text-[#8A6A1E]';
      default:
        return 'bg-bege/50 text-carvao/80';
    }
  }
}
