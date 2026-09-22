import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { HealthService } from './health.service';

describe('HealthService', () => {
  it('deve consultar a saúde do backend', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(HealthService);
    const http = TestBed.inject(HttpTestingController);
    let status = '';
    service.verificarBackend().subscribe((resposta) => (status = resposta.status));
    const request = http.expectOne(`${environment.apiUrl}/health`);
    expect(request.request.method).toBe('GET');
    request.flush({ status: 'UP' });
    expect(status).toBe('UP');
    http.verify();
  });
});
