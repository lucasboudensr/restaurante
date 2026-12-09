import { CanDeactivateFn } from '@angular/router';

export interface OperacaoPendente { podeSair(): boolean; }

export const operacaoPendenteGuard: CanDeactivateFn<OperacaoPendente> = componente => componente.podeSair();
