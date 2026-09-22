import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { AreaComponent } from './area.component';

describe('AreaComponent', () => {
  it('deve mostrar o título e encerrar a sessão', async () => {
    const auth = { logout: vi.fn() };
    const router = { navigate: vi.fn() };
    await TestBed.configureTestingModule({
      imports: [AreaComponent],
      providers: [
        { provide: AuthService, useValue: auth },
        { provide: Router, useValue: router },
        { provide: ActivatedRoute, useValue: { snapshot: { data: { titulo: 'Caixa' } } } }
      ]
    }).compileComponents();
    const fixture = TestBed.createComponent(AreaComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Caixa');
    fixture.nativeElement.querySelector('button').click();
    expect(auth.logout).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });
});
