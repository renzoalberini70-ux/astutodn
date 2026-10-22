package com.astutodn.api.service;

import com.astutodn.api.domain.Administrador;
import com.astutodn.api.dto.Dtos.LoginRequest;
import com.astutodn.api.dto.Dtos.LoginResponse;
import com.astutodn.api.repo.AdministradorRepository;
import com.astutodn.api.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
    private final AdministradorRepository admins;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    public AuthService(AdministradorRepository admins, PasswordEncoder encoder, JwtService jwt) {
        this.admins = admins;
        this.encoder = encoder;
        this.jwt = jwt;
    }

    public static class CredencialesInvalidasException extends RuntimeException {
        public CredencialesInvalidasException() { super("Email o contraseña incorrectos"); }
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest req) {
        Administrador a = admins.findByEmailIgnoreCase(req.email().trim())
                .filter(x -> encoder.matches(req.password(), x.getPasswordHash()))
                .orElseThrow(CredencialesInvalidasException::new);
        JwtService.Token t = jwt.emitir(a.getEmail(), a.getNombre());
        return new LoginResponse(t.valor(), a.getNombre(), a.getEmail(), t.expiraEn());
    }
}
