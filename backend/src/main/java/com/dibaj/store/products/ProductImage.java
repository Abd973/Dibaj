package com.dibaj.store.products;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** A product photo, ordered by {@code sortOrder}, then by id. */
@Entity
@Table(name = "product_images")
@Getter
@Setter
@NoArgsConstructor
public class ProductImage {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "product_id", nullable = false)
	private Product product;

	/** Set only for images that point at an external URL; uploads leave it null. */
	@Column(columnDefinition = "text")
	private String url;

	@Column(name = "alt_text", length = 255)
	private String altText;

	@Column(name = "sort_order", nullable = false)
	private int sortOrder;

	/** MIME type of an uploaded image, for example {@code image/png}. */
	@Column(name = "content_type", length = 100)
	private String contentType;

	@Column(name = "byte_size")
	private Integer byteSize;

	@Column(name = "original_filename", length = 255)
	private String originalFilename;

	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	/**
	 * The URL the frontend can render: the stored external URL, or the public
	 * endpoint that serves the uploaded bytes.
	 */
	public String effectiveUrl() {
		return url != null ? url : "/api/images/" + id;
	}

	@PrePersist
	void onCreate() {
		createdAt = Instant.now();
	}
}
