package com.astutodn.api.repo;

import com.astutodn.api.domain.Administrador;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AdministradorRepository extends JpaRepository<Administrador, Long> {
    Optional<Administrador> findByEmailIgnoreCase(String email);
}
