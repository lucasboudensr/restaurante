import { ValidatorFn } from '@angular/forms';
export { textoObrigatorio } from '../../../core/validators/texto-obrigatorio';

export function senhaValida(obrigatoria: boolean): ValidatorFn {
  return control => {
    const senha = control.value as string;
    if (!senha) return obrigatoria ? { required: true } : null;
    return senha.trim() && senha.length >= 8 && new TextEncoder().encode(senha).length <= 72
      ? null : { senhaInvalida: true };
  };
}
