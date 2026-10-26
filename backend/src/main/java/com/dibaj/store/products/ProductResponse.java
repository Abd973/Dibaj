package com.dibaj.store.products;

import java.math.BigDecimal;
import java.util.List;

public record ProductResponse(
		Long id,
		String name,
		String description,
		BigDecimal price,
		List<ProductImageResponse> images,
		List<ProductVariantResponse> variants,
		boolean isActive) {

	/**
	 * Maps an entity to the public shape. Must run while the product's lazy
	 * collections are still reachable (inside a transaction).
	 */
	public static ProductResponse from(Product product) {
		List<ProductImageResponse> images = product.getImages().stream()
				.map(image -> new ProductImageResponse(                        image.effectiveUrl(),
						image.getAltText() != null ? image.getAltText() : product.getName()))
				.toList();

		List<ProductVariantResponse> variants = product.getVariants().stream()
				.filter(ProductVariant::isActive)
				.map(variant -> new ProductVariantResponse(variant.getId(), variant.getName()))
				.toList();

		return new ProductResponse(
				product.getId(),
				product.getName(),
				product.getDescription() != null ? product.getDescription() : "",
				product.getPrice(),
				images,
				variants,
				product.isActive());
	}

	public record ProductImageResponse(String url, String alt) {
	}

	public record ProductVariantResponse(Long id, String name) {
	}

}
