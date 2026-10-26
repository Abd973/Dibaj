package com.dibaj.store.products;

import java.math.BigDecimal;
import java.util.List;

/**
 * Admin-facing product shape. Unlike the public {@link ProductResponse} it also
 * exposes ids and inactive variants/images, because the dashboard has to edit and
 * delete them.
 */
public record AdminProductResponse(
    Long id,
    String name,
    String description,
    BigDecimal price,
    boolean isActive,
    List<AdminVariant> variants,
    List<AdminImage> images
) {
    public static AdminProductResponse from(Product product) {
        List<AdminVariant> variants = product.getVariants().stream()
            .map(variant -> new AdminVariant(
                variant.getId(), variant.getName(), variant.isActive(), variant.getSortOrder()))
            .toList();

        List<AdminImage> images = product.getImages().stream()
            .map(image -> new AdminImage(
                image.getId(), image.effectiveUrl(), image.getAltText(), image.getSortOrder()))
            .toList();

        return new AdminProductResponse(
            product.getId(),
            product.getName(),
            product.getDescription() != null ? product.getDescription() : "",
            product.getPrice(),
            product.isActive(),
            variants,
            images
        );
    }

    public record AdminVariant(Long id, String name, boolean isActive, int sortOrder) {
    }

    public record AdminImage(Long id, String url, String altText, int sortOrder) {
    }
}
