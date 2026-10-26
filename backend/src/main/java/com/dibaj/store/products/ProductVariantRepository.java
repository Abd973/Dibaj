package com.dibaj.store.products;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductVariantRepository extends JpaRepository<ProductVariant, Long> {

	/** Matches on the owning product's id, so a variant cannot be edited through the wrong product. */
	Optional<ProductVariant> findByIdAndProductId(Long id, Long productId);

	Optional<ProductVariant> findByIdAndProductIdAndActiveTrue(Long id, Long productId);
}
