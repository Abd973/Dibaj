package com.dibaj.store.shipping;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ShippingRateRepository extends JpaRepository<ShippingRate, Long> {

	List<ShippingRate> findByEnabledTrueOrderByGovernorateAsc();

	List<ShippingRate> findAllByOrderByGovernorateAsc();

	/** Used at checkout: an empty result means delivery is unavailable for that governorate. */
	Optional<ShippingRate> findByGovernorateAndEnabledTrue(String governorate);

	/**
	 * Used when the seller adds a city: the governorate name comes from this table,
	 * so an unknown one is a typo rather than a new governorate.
	 */
	boolean existsByGovernorate(String governorate);
}
