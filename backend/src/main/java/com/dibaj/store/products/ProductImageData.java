package com.dibaj.store.products;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * The bytes of an uploaded product photo. Kept in its own table (one row per
 * image) so listing products never loads image data into memory.
 */
@Entity
@Table(name = "product_image_data")
@Getter
@Setter
@NoArgsConstructor
public class ProductImageData {

    /** Same value as the owning {@code product_images.id}. */
    @Id
    @Column(name = "image_id")
    private Long imageId;

    @Column(nullable = false, columnDefinition = "bytea")
    private byte[] data;
}
