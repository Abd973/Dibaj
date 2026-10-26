package com.dibaj.store.products;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

/** Spring Data derives the queries from the method names; no SQL strings needed. */
public interface ProductRepository extends JpaRepository<Product, Long> {

	List<Product> findByActiveTrueOrderByIdAsc();

	Optional<Product> findByIdAndActiveTrue(Long id);

	List<Product> findAllByOrderByIdAsc();
}
