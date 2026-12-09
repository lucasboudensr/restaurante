import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, of, switchMap } from 'rxjs';
import { EstoqueService } from '../../core/services/estoque.service';
import { ExtratoEstoque, MovimentacaoDados, PaginaEstoque, PosicaoEstoque, TipoMovimentacao } from '../../core/models/estoque.model';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
 selector: 'app-estoque', imports: [ReactiveFormsModule, DatePipe],
 templateUrl: './estoque.component.html',
 styleUrls: ['../administracao/administracao.scss', './estoque.component.scss']
})
export class EstoqueComponent {
 private readonly api = inject(EstoqueService);
 private readonly destroy = inject(DestroyRef);
 private readonly fb = inject(FormBuilder);
 private consulta = { filtro: '', baixo: false, ativo: '' };
 private tentativa: { produtoId: number; dados: MovimentacaoDados } | null = null;
 readonly pagina = signal<PaginaEstoque | null>(null);
 readonly historico = signal<ExtratoEstoque | null>(null);
 readonly selecionado = signal<PosicaoEstoque | null>(null);
 readonly ocupado = signal(false);
 readonly erro = signal('');
 readonly sucesso = signal('');
 readonly filtros = this.fb.nonNullable.group({ filtro: ['', Validators.maxLength(150)], baixo: [false], ativo: [''] });
 readonly movimento = this.fb.nonNullable.group({ tipo: ['ENTRADA' as TipoMovimentacao, Validators.required], quantidade: [1, [Validators.required, Validators.min(1), Validators.max(2147483647), Validators.pattern(/^\d+$/)]], justificativa: ['', Validators.maxLength(500)] });
 readonly minimo = this.fb.nonNullable.group({ valor: [0, [Validators.required, Validators.min(0), Validators.max(2147483647), Validators.pattern(/^\d+$/)]] });
 readonly tipos: Record<TipoMovimentacao, string> = { ENTRADA: 'Entrada', SAIDA: 'Saída', AJUSTE_ENTRADA: 'Ajuste: adicionar', AJUSTE_SAIDA: 'Ajuste: retirar' };
 constructor() {
  const filtro = inject(ActivatedRoute, { optional: true })?.snapshot.queryParamMap.get('filtro');
  if (filtro && filtro.length <= 150) this.filtros.controls.filtro.setValue(filtro);
  this.carregar();
 }
 carregar(page = 0): void {
  if (this.ocupado() || this.filtros.invalid) return;
  const f = this.filtros.getRawValue();
  this.consulta = { ...f, filtro: f.filtro.trim() };
  this.consultar(page, true);
 }
 /** Mantém os filtros da última consulta; alterações ainda não aplicadas só valem após Consultar. */
 mudarPagina(page: number): void {
  if (this.ocupado() || page < 0 || page >= (this.pagina()?.totalPages ?? 0)) return;
  this.consultar(page, true);
 }
 private consultar(page: number, atualizarSelecionado = false): void {
  this.ocupado.set(true); this.erro.set('');
  const { filtro, baixo, ativo } = this.consulta;
  this.api.listar(filtro, baixo, ativo, page).pipe(
   switchMap(p => page > 0 && p.content.length === 0 && page >= p.totalPages
    ? this.api.listar(filtro, baixo, ativo, Math.max(0, p.totalPages - 1)) : of(p)),
   takeUntilDestroyed(this.destroy), finalize(() => this.ocupado.set(false))
  ).subscribe({
   next: p => {
    this.pagina.set(p);
    const selecionado = this.selecionado();
    if (selecionado) {
     const atual = p.content.find(item => item.produtoId === selecionado.produtoId);
     if (!atual) this.selecionado.set(null);
     else if (atualizarSelecionado) {
      this.selecionado.set(atual);
      this.minimo.reset({ valor: atual.estoqueMinimo });
     }
    }
   },
   error: e => { this.pagina.set(null); this.selecionado.set(null); this.falha(e); }
  });
 }
 selecionar(p: PosicaoEstoque): void {
  if (this.ocupado()) return;
  this.selecionado.set(p); this.historico.set(null); this.sucesso.set(''); this.erro.set('');
  this.minimo.reset({ valor: p.estoqueMinimo }); this.movimento.reset({ tipo: 'ENTRADA', quantidade: 1, justificativa: '' });
  this.extrato();
 }
 extrato(page = 0): void {
  const p = this.selecionado(); if (!p || this.ocupado()) return;
  this.ocupado.set(true); this.erro.set('');
  this.api.extrato(p.produtoId, page).pipe(takeUntilDestroyed(this.destroy), finalize(() => this.ocupado.set(false))).subscribe({ next: h => this.historico.set(h), error: e => { this.historico.set(null); this.falha(e); } });
 }
 registrar(): void {
  const p = this.selecionado(); if (!p || !p.ativo || this.ocupado()) return;
  this.movimento.markAllAsTouched(); if (this.movimento.invalid) return;
  const v = this.movimento.getRawValue(); v.justificativa = v.justificativa.trim();
  if (v.tipo.startsWith('AJUSTE') && !v.justificativa) { this.erro.set('Informe a justificativa do ajuste.'); return; }
  const anterior = this.tentativa;
  const repetindo = anterior && anterior.produtoId === p.produtoId && anterior.dados.tipo === v.tipo && anterior.dados.quantidade === v.quantidade && anterior.dados.justificativa === v.justificativa;
  if (!repetindo && (v.tipo === 'SAIDA' || v.tipo === 'AJUSTE_SAIDA') && v.quantidade > p.saldo) { this.erro.set('Saldo insuficiente para esta saída.'); return; }
  if (!repetindo) {
   this.tentativa = { produtoId: p.produtoId, dados: { ...v, chave: crypto.randomUUID() } };
  }
  this.ocupado.set(true); this.erro.set(''); this.sucesso.set('');
  this.api.movimentar(p.produtoId, this.tentativa!.dados).pipe(takeUntilDestroyed(this.destroy)).subscribe({
   next: () => { this.tentativa = null; this.selecionado.set(null); this.historico.set(null); this.sucesso.set('Movimentação registrada.'); this.ocupado.set(false); this.consultar(this.pagina()?.number ?? 0); },
   error: e => this.falha(e)
  });
 }
 salvarMinimo(): void {
  const p = this.selecionado(); if (!p || !p.ativo || this.ocupado()) return;
  this.minimo.markAllAsTouched(); if (this.minimo.invalid) return;
  this.ocupado.set(true); this.erro.set(''); this.sucesso.set('');
  this.api.minimo(p.produtoId, this.minimo.getRawValue().valor).pipe(takeUntilDestroyed(this.destroy)).subscribe({
   next: atualizado => { this.selecionado.set(atualizado); this.sucesso.set('Estoque mínimo atualizado.'); this.ocupado.set(false); this.consultar(this.pagina()?.number ?? 0); }, error: e => this.falha(e)
  });
 }
 private falha(e: unknown): void {
  this.ocupado.set(false);
  this.erro.set(e instanceof HttpErrorResponse && e.status === 409 && typeof e.error?.mensagem === 'string' ? e.error.mensagem : 'Não foi possível concluir a operação. Verifique sua sessão e tente novamente.');
 }
}
