package com.astutodn.api.repo;

import com.astutodn.api.domain.Categoria;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CategoriaRepository extends JpaRepository<Categoria, Long> {
    List<Categoria> findAllByOrderByOrdenAsc();
    Optional<Categoria> findBySlug(String slug);
    Optional<Categoria> findByNombreIgnoreCase(String nombre);
}
