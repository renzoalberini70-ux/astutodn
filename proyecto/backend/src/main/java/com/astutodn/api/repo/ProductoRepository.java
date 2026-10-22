package com.astutodn.api.repo;

import com.astutodn.api.domain.Producto;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProductoRepository extends JpaRepository<Producto, Long> {
    @EntityGraph(attributePaths = {"categoria"})
    List<Producto> findAllByVisibleTrue();

    @EntityGraph(attributePaths = {"categoria"})
    List<Producto> findAllByOrderByFechaIngresoDescIdDesc();

    @EntityGraph(attributePaths = {"categoria"})
    Optional<Producto> findBySlugAndVisibleTrue(String slug);

    boolean existsBySlug(String slug);
}
