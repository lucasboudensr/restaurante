import '@angular/common/locales/global/pt';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, HostListener, inject, signal } from '@angular/core';
import { distinctUntilChanged, map, skip, Subscription } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { DatePipe, DecimalPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ComandaExtrato, ItemComanda, ItemUnitarioRequest } from '../../core/models/comanda-extrato.model';
import { ComandaExtratoService } from '../../core/services/comanda-extrato.service';
import { AuthService } from '../../core/services/auth.service';
import { ModalDirective } from '../../shared/components/modal.directive';
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-comanda-extrato', imports: [FormsModule, RouterLink, DatePipe, DecimalPipe, ModalDirective],
  templateUrl: './comanda-extrato.component.html', styleUrl: './comanda-extrato.component.scss'
})
export class ComandaExtratoComponent {
  private readonly api = inject(ComandaExtratoService);
  private readonly destroy = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private consulta?: Subscription;
  numero = Number(this.route.snapshot.paramMap.get('numero'));
  readonly podeOperar = inject(AuthService).possuiPerfil(['ROLE_ADMIN', 'ROLE_GERENTE', 'ROLE_CAIXA']);
  readonly rotulos = { LIVRE: 'Livre', EM_USO: 'Em uso', BLOQUEADA: 'Bloqueada' };
  readonly extrato = signal<ComandaExtrato | null>(null);
  readonly ocupado = signal(false);
  readonly erro = signal('');
  readonly modal = signal(false);
  readonly cancelando = signal<ItemComanda | null>(null);
  readonly pendente = signal<ItemUnitarioRequest | null>(null);
  readonly podeLiberar = computed(() => {
    const e = this.extrato();
    return this.podeOperar && e?.comanda.status === 'EM_USO' && !e.itens.some(i => i.status === 'ATIVO');
  });
  codigoBarras = '';
  quantidade: number | null = 1;
  justificativa = '';
  constructor() {
    this.carregar();
    this.route.paramMap?.pipe(map(p => Number(p.get('numero'))), distinctUntilChanged(), skip(1),
      takeUntilDestroyed(this.destroy)).subscribe(numero => {
      this.consulta?.unsubscribe(); this.ocupado.set(false);
      this.numero = numero; this.extrato.set(null); this.modal.set(false); this.cancelando.set(null);
      this.codigoBarras = ''; this.quantidade = 1; this.carregar();
    });
  }
  carregar(): void {
    if (this.ocupado()) return;
    if (!Number.isInteger(this.numero) || this.numero < 1 || this.numero > 100) {
      this.erro.set('Número de comanda inválido.'); return;
    }
    this.ocupado.set(true); this.erro.set('');
    this.consulta = this.api.obter(this.numero).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: e => { this.extrato.set(e); this.ocupado.set(false); },
      error: () => { this.ocupado.set(false); this.extrato.set(null); this.erro.set('Não foi possível carregar o extrato. Tente novamente.'); }
    });
  }
  podeSair(): boolean {
    if (!this.pendente() && !(this.cancelando() && this.ocupado())) return true;
    this.erro.set('Aguarde ou repita a operação pendente antes de sair, para confirmar o resultado sem duplicar.');
    return false;
  }
  @HostListener('window:beforeunload', ['$event'])
  antesDeSair(event: BeforeUnloadEvent): void {
    if (!this.podeSair()) { event.preventDefault(); event.returnValue = ''; }
  }
  abrirAdicao(): void {
    if (!this.podeOperar || this.ocupado() || this.extrato()?.comanda.status !== 'EM_USO') return;
    this.erro.set(''); this.modal.set(true);
  }
  fecharAdicao(): void { if (!this.ocupado() && !this.pendente()) this.modal.set(false); }
  adicionar(): void {
    if (!this.podeOperar || this.ocupado() || this.extrato()?.comanda.status !== 'EM_USO') return;
    if (!this.pendente()) {
      if (!this.codigoBarras.trim() || this.codigoBarras.trim().length > 50 || !Number.isInteger(this.quantidade)
          || this.quantidade! < 1 || this.quantidade! > 2147483647) {
        this.erro.set('Informe código de barras e quantidade inteira positiva.'); return;
      }
      this.pendente.set({ codigoBarras: this.codigoBarras.trim(), quantidade: this.quantidade!, chaveIdempotencia: crypto.randomUUID() });
    }
    this.ocupado.set(true); this.erro.set('');
    this.api.adicionar(this.numero, this.pendente()!).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: e => {
        this.extrato.set(e); this.ocupado.set(false); this.pendente.set(null);
        this.modal.set(false); this.codigoBarras = ''; this.quantidade = 1;
      },
      error: (e: HttpErrorResponse) => {
        this.ocupado.set(false);
        if (e.status === 0 || e.status === 408 || e.status >= 500 || (e.status >= 200 && e.status < 300)) {
          this.erro.set('Resposta incerta. Tente novamente com os mesmos dados, sem duplicar o lançamento.');
        } else {
          this.pendente.set(null);
          this.erro.set(e.status === 409 ? 'Estoque insuficiente, produto inativo ou comanda indisponível. Confira os dados.'
            : e.status === 404 ? 'Produto ou comanda não encontrado.' : 'Não foi possível adicionar o produto. Confira os dados e suas permissões.');
        }
      }
    });
  }
  liberar(): void {
    const comanda = this.extrato()?.comanda;
    if (!comanda || !this.podeLiberar() || this.ocupado() || this.pendente()) return;
    this.ocupado.set(true); this.erro.set('');
    this.consulta = this.api.liberar(comanda).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: () => { this.ocupado.set(false); this.carregar(); },
      error: (e: HttpErrorResponse) => {
        this.ocupado.set(false);
        this.erro.set(e.status === 409
          ? 'A comanda foi alterada e não pôde ser liberada. Atualize o extrato e confira os itens.'
          : 'Não foi possível confirmar a liberação. Atualize o extrato para conferir o estado da comanda.');
      }
    });
  }
  solicitarCancelamento(item: ItemComanda): void {
    if (!this.podeOperar || this.ocupado() || this.pendente() || item.status !== 'ATIVO'
        || this.extrato()?.comanda.status !== 'EM_USO') return;
    this.justificativa = ''; this.erro.set(''); this.cancelando.set(item);
  }
  desistirCancelamento(): void { if (!this.ocupado()) this.cancelando.set(null); }
  confirmarCancelamento(): void {
    const item = this.cancelando();
    if (!item || !this.podeOperar || this.ocupado()) return;
    if (!this.justificativa.trim() || this.justificativa.length > 500) {
      this.erro.set('Informe a justificativa do cancelamento (até 500 caracteres).'); return;
    }
    this.ocupado.set(true); this.erro.set('');
    this.api.cancelar(this.numero, item.id, this.justificativa.trim()).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: e => { this.extrato.set(e); this.ocupado.set(false); this.cancelando.set(null); },
      error: (e: HttpErrorResponse) => {
        this.ocupado.set(false);
        this.erro.set(e.status === 409 || e.status === 404
          ? 'O item não pode mais ser cancelado: a comanda foi alterada ou a venda já foi finalizada. Volte e atualize o extrato.'
          : 'Não foi possível confirmar o cancelamento. Tente novamente; o estoque será estornado apenas uma vez.');
      }
    });
  }
}
