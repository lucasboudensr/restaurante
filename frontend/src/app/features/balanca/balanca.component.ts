import { ChangeDetectionStrategy, AfterViewInit, ChangeDetectorRef, Component, DestroyRef, ElementRef, HostListener, Injector, ViewChild, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { distinctUntilChanged, finalize, map, skip } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { ComandaService } from '../../core/services/comanda.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-balanca',
  imports: [FormsModule, RouterLink],
  templateUrl: './balanca.component.html',
  styleUrl: './balanca.component.scss'
})
export class BalancaComponent implements AfterViewInit {
  private readonly api = inject(ComandaService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly router = inject(Router);
  private readonly changeDetector = inject(ChangeDetectorRef);
  @ViewChild('campoPeso') campoPeso!: ElementRef<HTMLInputElement>;
  @ViewChild('campoComanda') campoComanda!: ElementRef<HTMLInputElement>;
  numero: number | null = null;
  peso: number | null = null;
  readonly preco = signal('');
  readonly carregandoPreco = signal(false);
  readonly enviando = signal(false);
  readonly erro = signal('');
  readonly confirmacao = signal('');
  // Preserva o mesmo corpo/chave quando a resposta se perde na rede.
  readonly pendente = signal<{ numero: number; peso: number; chave: string } | null>(null);

  constructor() {
    const route = inject(ActivatedRoute);
    const numero = Number(route.snapshot.queryParamMap.get('numero'));
    if (this.valido(numero)) this.numero = numero;
    this.carregarPreco();
    route.queryParamMap.pipe(map(p => Number(p.get('numero'))), distinctUntilChanged(), skip(1),
      takeUntilDestroyed(this.destroyRef)).subscribe(numero => {
      this.numero = this.valido(numero) ? numero : null;
      this.limpar();
      this.changeDetector.markForCheck();
    });
  }
  ngAfterViewInit(): void { this.focarPeso(); }
  carregarPreco(): void {
    if (this.carregandoPreco()) return;
    this.carregandoPreco.set(true);
    this.api.precoPesagem().pipe(takeUntilDestroyed(this.destroyRef),
      finalize(() => this.carregandoPreco.set(false))).subscribe({
      next: resposta => { this.preco.set(resposta.precoKg); this.erro.set(''); },
      error: () => { this.preco.set(''); this.erro.set('Não foi possível consultar o preço. Atualize para tentar novamente.'); }
    });
  }
  valido(valor: number | null): valor is number {
    return valor !== null && Number.isInteger(valor) && valor > 0 && valor <= 2147483647;
  }
  previa(): string {
    if (!this.valido(this.peso) || !/^\d+\.\d{2}$/.test(this.preco())) return '—';
    const centavosKg = BigInt(this.preco().replace('.', ''));
    const centavos = (BigInt(this.peso) * centavosKg + 500n) / 1000n;
    return `${centavos / 100n},${(centavos % 100n).toString().padStart(2, '0')}`;
  }
  confirmar(): void {
    if (this.enviando()) return;
    const envio = this.pendente();
    if (!envio && (!this.valido(this.numero) || !this.valido(this.peso) || !this.preco())) {
      this.erro.set('Informe uma comanda e um peso inteiro positivo em gramas.');
      this.focarPeso(); return;
    }
    const dados = envio ?? { numero: this.numero!, peso: this.peso!, chave: crypto.randomUUID() };
    this.pendente.set(dados);
    this.enviando.set(true); this.erro.set(''); this.confirmacao.set('');
    this.api.lancarPeso(dados.numero, dados.peso, dados.chave)
      .pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: item => {
          this.enviando.set(false); this.pendente.set(null);
          this.confirmacao.set(`Comanda ${item.numeroComanda}: ${item.pesoEmGramas} g registrados. Valor: R$ ${item.valor.replace('.', ',')}.`);
          this.peso = null; this.carregarPreco(); this.focarPeso();
        },
        error: (error: HttpErrorResponse) => {
          this.enviando.set(false);
          if (error.status === 0 || error.status === 408 || error.status >= 500 || (error.status >= 200 && error.status < 300)) {
            this.erro.set('Resposta não confirmada. Reenvie o mesmo lançamento para verificar sem duplicar.');
          } else {
            this.pendente.set(null);
            this.erro.set(error.status === 409 ? 'Comanda bloqueada ou lançamento em conflito. Confira os dados.' :
              error.status === 404 ? 'Comanda ou preço não encontrado.' : 'Não foi possível lançar. Verifique os dados e sua permissão.');
          }
          this.focarPeso();
        }
      });
  }
  limpar(): void {
    if (this.enviando() || this.pendente()) return;
    this.peso = null; this.erro.set(''); this.confirmacao.set(''); this.focarPeso();
  }
  sair(): void {
    if (this.enviando() || this.pendente()) return;
    this.injector.get(AuthService).logout();
    void this.router.navigate(['/login']);
  }
  focarPeso(): void { this.campoPeso?.nativeElement.focus(); }
  podeSair(): boolean {
    if (!this.enviando() && !this.pendente()) return true;
    this.erro.set('Aguarde ou reenvie a pesagem pendente antes de sair, para confirmar sem duplicar.');
    return false;
  }
  @HostListener('window:beforeunload', ['$event'])
  antesDeSair(event: BeforeUnloadEvent): void {
    if (!this.podeSair()) { event.preventDefault(); event.returnValue = ''; }
  }
  @HostListener('document:keydown', ['$event'])
  atalho(event: KeyboardEvent): void {
    if (event.key === 'F2') { event.preventDefault(); this.campoComanda.nativeElement.focus(); }
    if (event.key === 'Escape') { event.preventDefault(); this.limpar(); }
  }
}
