package com.astutodn.api.security;

import com.astutodn.api.config.AppProperties;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Date;
import java.util.Optional;

@Service
public class JwtService {
    private final SecretKey clave;
    private final int horas;

    public JwtService(AppProperties props) {
        byte[] bytes = props.jwt().secret().getBytes(StandardCharsets.UTF_8);
        if (bytes.length < 32) throw new IllegalStateException("JWT_SECRET tiene que tener al menos 32 caracteres");
        this.clave = Keys.hmacShaKeyFor(bytes);
        this.horas = props.jwt().horas();
    }

    public record Token(String valor, long expiraEn) {}

    public Token emitir(String email, String nombre) {
        Instant ahora = Instant.now();
        Instant expira = ahora.plus(horas, ChronoUnit.HOURS);
        String jwt = Jwts.builder()
                .subject(email)
                .claim("nombre", nombre)
                .claim("rol", "ADMIN")
                .issuedAt(Date.from(ahora))
                .expiration(Date.from(expira))
                .signWith(clave)
                .compact();
        return new Token(jwt, expira.toEpochMilli());
    }

    public Optional<Claims> validar(String token) {
        try {
            return Optional.of(Jwts.parser().verifyWith(clave).build().parseSignedClaims(token).getPayload());
        } catch (JwtException | IllegalArgumentException e) {
            return Optional.empty();
        }
    }
}
