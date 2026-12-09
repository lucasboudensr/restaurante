import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { finalize, Subscription } from 'rxjs';
import { PrecoKg } from '../../../core/models/administracao.model';
import { ParametroService } from '../../../core/services/parametro.service';
import { UsuarioService } from '../../../core/services/usuario.service';
import { erroAdministracao } from '../administracao-error';
import { dataBrasilia, decimalParaMoeda, mascararMoeda, moedaParaDecimal, precoValido } from './moeda';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-parametros',
  imports: [ReactiveFormsModule],
  templateUrl: './parametros.component.html',
  styleUrls: ['../administracao.scss', './parametros.component.scss']
})
export class ParametrosComponent implements OnInit {
  private readonly service = inject(ParametroService);
  private readonly usuarios = inject(UsuarioService);
  private readonly destroyRef = inject(DestroyRef);
  private consultaResponsavel?: Subscription;
  protected readonly preco = signal<PrecoKg | null>(null);
  protected readonly responsavel = signal('');
  protected readonly carregando = signal(false);
  protected readonly salvando = signal(false);
  protected readonly mensagemErro = signal('');
  protected readonly mensagemSucesso = signal('');
  protected readonly formulario = inject(FormBuilder).nonNullable.group({ valor: ['', precoValido] });
  protected readonly formatarMoeda = decimalParaMoeda;
  protected readonly formatarData = dataBrasilia;

  ngOnInit(): void { this.carregar(); }

  protected carregar(): void {
    if (this.carregando()) return;
    this.carregando.set(true);
    this.mensagemErro.set('');
    this.service.buscarPrecoKg().pipe(takeUntilDestroyed(this.destroyRef),
      finalize(() => this.carregando.set(false))).subscribe({
      next: preco => this.exibir(preco),
      error: erro => this.mensagemErro.set(erroAdministracao(erro, 'Não foi possível carregar o preço. Tente novamente.'))
    });
  }

  protected aplicarMascara(event: Event): void {
    const input = event.target as HTMLInputElement;
    const valor = mascararMoeda(input.value);
    this.formulario.controls.valor.setValue(valor);
    input.value = valor;
    this.mensagemSucesso.set('');
  }

  protected selecionar(event: Event): void { (event.target as HTMLInputElement).select(); }

  protected salvar(): void {
    if (this.salvando() || !this.preco()) return;
    const valor = moedaParaDecimal(this.formulario.controls.valor.value);
    if (valor === null) {
      this.formulario.markAllAsTouched();
      return;
    }
    this.salvando.set(true);
    this.mensagemErro.set('');
    this.mensagemSucesso.set('');
    this.service.atualizarPrecoKg(valor).pipe(takeUntilDestroyed(this.destroyRef),
      finalize(() => this.salvando.set(false))).subscribe({
      next: preco => {
        this.exibir(preco);
        this.mensagemSucesso.set('Preço salvo com sucesso.');
      },
      error: erro => this.mensagemErro.set(erroAdministracao(erro, 'Não foi possível salvar o preço. Tente novamente.'))
    });
  }

  private exibir(preco: PrecoKg): void {
    this.preco.set(preco);
    this.formulario.reset({ valor: decimalParaMoeda(preco.valor) });
    this.consultaResponsavel?.unsubscribe();
    if (preco.usuarioAtualizacaoId === null) {
      this.responsavel.set('Sistema — configuração inicial');
      return;
    }
    this.responsavel.set('Carregando responsável…');
    this.consultaResponsavel = this.usuarios.buscar(preco.usuarioAtualizacaoId)
      .pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: usuario => this.responsavel.set(usuario.nome),
        error: () => this.responsavel.set('Responsável indisponível')
      });
  }
}
