package com.astutodn.api.seed;

import com.astutodn.api.config.AppProperties;
import com.astutodn.api.domain.Administrador;
import com.astutodn.api.repo.AdministradorRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Crea el usuario administrador inicial si todavía no hay ninguno. */
@Component
@Order(1)
public class AdminSeeder implements CommandLineRunner {
    private static final Logger log = LoggerFactory.getLogger(AdminSeeder.class);

    private final AdministradorRepository admins;
    private final PasswordEncoder encoder;
    private final AppProperties props;

    public AdminSeeder(AdministradorRepository admins, PasswordEncoder encoder, AppProperties props) {
        this.admins = admins;
        this.encoder = encoder;
        this.props = props;
    }

    @Override
    public void run(String... args) {
        if (admins.count() > 0) return;
        Administrador a = new Administrador();
        a.setEmail(props.admin().email().trim().toLowerCase());
        a.setNombre(props.admin().nombre());
        a.setPasswordHash(encoder.encode(props.admin().password()));
        admins.save(a);
        log.warn("Administrador inicial creado: {} — cambiá ADMIN_PASSWORD antes de publicar.", a.getEmail());
    }
}
