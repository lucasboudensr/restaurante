package com.restaurant.management.entity;

import java.time.Instant;
import java.util.Collection;
import java.util.HashSet;
import java.util.Set;

import org.hibernate.annotations.Generated;
import org.hibernate.generator.EventType;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

@Entity
@Table(name = "tb_usuario")
public class Usuario implements UserDetails {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String nome;

    @Column(nullable = false, unique = true, length = 150)
    private String email;

    @Column(nullable = false, length = 255)
    private String senha;

    @Column(nullable = false)
    private boolean ativo = true;

    @Column(name = "data_criacao", nullable = false, insertable = false, updatable = false)
    @Generated(event = EventType.INSERT)
    private Instant dataCriacao;

    @Version
    @Column(nullable = false)
    private Long versao;

    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(
            name = "tb_usuario_perfil",
            joinColumns = @JoinColumn(name = "usuario_id"),
            inverseJoinColumns = @JoinColumn(name = "perfil_id"))
    private Set<Perfil> perfis = new HashSet<>();

    protected Usuario() {
    }

    public static Usuario criarComSenhaCodificada(
            String nome, String email, String senhaCodificada, Perfil perfil) {
        Usuario usuario = new Usuario();
        usuario.nome = nome;
        usuario.email = email;
        usuario.senha = senhaCodificada;
        usuario.perfis.add(perfil);
        return usuario;
    }

    public Long getId() {
        return id;
    }

    public void atualizar(String nome, String email, Set<Perfil> perfis) {
        this.nome = nome;
        this.email = email;
        this.perfis.clear();
        this.perfis.addAll(perfis);
    }

    public void alterarSenhaCodificada(String senhaCodificada) {
        this.senha = senhaCodificada;
    }

    public void alterarAtivo(boolean ativo) {
        this.ativo = ativo;
    }

    public String getNome() {
        return nome;
    }

    public String getEmail() {
        return email;
    }

    public Set<Perfil> getPerfis() {
        return Set.copyOf(perfis);
    }

    public Instant getDataCriacao() {
        return dataCriacao;
    }

    public Long getVersao() {
        return versao;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return perfis.stream()
                .map(Perfil::getNome)
                .map(nomePerfil -> nomePerfil.startsWith("ROLE_") ? nomePerfil : "ROLE_" + nomePerfil)
                .map(SimpleGrantedAuthority::new)
                .toList();
    }

    @Override
    public String getPassword() {
        return senha;
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public boolean isEnabled() {
        return ativo;
    }
}
