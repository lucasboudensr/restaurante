package com.restaurant.management.service;

import java.time.Clock;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
import com.restaurant.management.dto.PrecoKgRequest;
import com.restaurant.management.dto.PrecoKgResponse;
import com.restaurant.management.entity.HistoricoPrecoKg;
import com.restaurant.management.entity.ParametroSistema;
import com.restaurant.management.entity.Usuario;
import com.restaurant.management.exception.RecursoNaoEncontradoException;
import com.restaurant.management.repository.HistoricoPrecoKgRepository;
import com.restaurant.management.repository.ParametroSistemaRepository;
import com.restaurant.management.repository.UsuarioRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

@Service
@Validated
@Transactional(readOnly = true)
@PreAuthorize("hasRole('ROLE_ADMIN')")
public class ParametroService {
    private static final String PRECO_KG = "PRECO_KG_REFEICAO";
    private final ParametroSistemaRepository parametros;
    private final HistoricoPrecoKgRepository historicos;
    private final UsuarioRepository usuarios;
    private final Clock clock;

    public ParametroService(ParametroSistemaRepository parametros, HistoricoPrecoKgRepository historicos,
            UsuarioRepository usuarios, Clock clock) {
        this.parametros = parametros;
        this.historicos = historicos;
        this.usuarios = usuarios;
        this.clock = clock;
    }

    public PrecoKgResponse buscarPrecoKg() {
        return resposta(parametros.findByChave(PRECO_KG).orElseThrow(RecursoNaoEncontradoException::new));
    }

    @Transactional
    public PrecoKgResponse atualizarPrecoKg(@NotNull @Valid PrecoKgRequest request) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        Usuario usuario = usuarios.findByEmailIgnoreCase(email).filter(Usuario::isEnabled)
                .orElseThrow(() -> new UsernameNotFoundException("Usuário não encontrado"));
        ParametroSistema parametro = parametros.buscarParaAtualizacao(PRECO_KG)
                .orElseThrow(RecursoNaoEncontradoException::new);
        // Repetir o PUT com o mesmo valor nao representa nova alteracao de preco.
        if (parametro.getValor().compareTo(request.valor()) != 0) {
            var agora = clock.instant();
            historicos.save(new HistoricoPrecoKg(parametro.getValor(), request.valor(), agora, usuario.getId()));
            parametro.alterarValor(request.valor(), agora, usuario.getId());
            parametros.saveAndFlush(parametro);
        }
        return resposta(parametro);
    }

    private PrecoKgResponse resposta(ParametroSistema parametro) {
        return new PrecoKgResponse(parametro.getValor(), parametro.getDataAtualizacao(),
                parametro.getUsuarioAtualizacaoId());
    }
}
