import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AreaComponent } from './area.component';
import { AuthService } from '../../../core/services/auth.service';

describe('Menu do gerente', () => {
  it('deve oferecer produtos sem exibir links administrativos bloqueados', async () => {
    const auth = {
      possuiPerfil: vi.fn((perfis: readonly string[]) => perfis.includes('ROLE_GERENTE')),
      logout: vi.fn()
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'dashboard', component: AreaComponent, data: { titulo: 'Dashboard' } }]),
        { provide: AuthService, useValue: auth }
      ]
    });

    const harness = await RouterTestingHarness.create('/dashboard');
    const links = Array.from(harness.routeNativeElement!.querySelectorAll('nav a'));

    expect(links.map(link => link.getAttribute('href'))).toEqual(['/admin/produtos']);
  });
});
