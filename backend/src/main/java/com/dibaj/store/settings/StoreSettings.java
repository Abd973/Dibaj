package com.dibaj.store.settings;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Single-row table holding seller-managed settings. The database enforces the
 * single row with a {@code CHECK (id = 1)} constraint.
 */
@Entity
@Table(name = "store_settings")
@Getter
@Setter
@NoArgsConstructor
public class StoreSettings {

	/** The only row this table may contain. */
	public static final short SINGLETON_ID = 1;

	@Id
	@Column(nullable = false)
	private Short id;

	@Column(name = "free_shipping_min_items", nullable = false)
	private int freeShippingMinItems;

	@Column(name = "updated_at", nullable = false)
	private Instant updatedAt;

	@PrePersist
	@PreUpdate
	void touch() {
		updatedAt = Instant.now();
	}
}
