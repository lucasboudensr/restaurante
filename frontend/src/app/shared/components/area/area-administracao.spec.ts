import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthService } from '../../../core/services/auth.service';
import { AreaComponent } from './area.component';

describe('Navegação administrativa no dashboard', () => {
  it.each([true, false])('deve mostrar links somente quando administrador=%s', async administrador => {
    TestBed.configureTestingModule({ providers: [
      provideRouter([{ path: 'dashboard', component: AreaComponent, data: { titulo: 'Dashboard' } }]),
      { provide: AuthService, useValue: { possuiPerfil: vi.fn(() => administrador) } }
    ] });
    const harness = await RouterTestingHarness.create('/dashboard');
    const links = harness.routeNativeElement!.querySelectorAll('nav a');
    expect(links.length).toBe(administrador ? 2 : 0);
    if (administrador) {
      expect(links[0].getAttribute('href')).toBe('/admin/usuarios');
      expect(links[1].getAttribute('href')).toBe('/admin/parametros');
    }
  });
});
