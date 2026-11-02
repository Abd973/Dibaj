package com.dibaj.store.cities;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * One selectable delivery city (مركز/مدينة) under a governorate.
 *
 * This is reference data, not pricing: the shipping fee lives in
 * {@code shipping_rates} and is applied per governorate, so a city row can be
 * added, renamed, or hidden without touching what the customer pays.
 */
@Entity
@Table(name = "cities")
@Getter
@Setter
@NoArgsConstructor
public class City {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	/** Canonical governorate name, the same string used by shipping_rates. */
	@Column(nullable = false, length = 100)
	private String governorate;

	@Column(nullable = false, length = 120)
	private String name;

	@Column(name = "sort_order", nullable = false)
	private int sortOrder;

	@Column(name = "is_enabled", nullable = false)
	private boolean enabled = true;
}
