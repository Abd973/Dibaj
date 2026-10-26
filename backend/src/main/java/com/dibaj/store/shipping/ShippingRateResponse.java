package com.dibaj.store.shipping;

import java.math.BigDecimal;

/** Public API shape of a shipping rate; keeps the JPA entity out of the contract. */
public record ShippingRateResponse(Long id, String governorate, BigDecimal fee, boolean isEnabled) {

	static ShippingRateResponse from(ShippingRate rate) {
		return new ShippingRateResponse(rate.getId(), rate.getGovernorate(), rate.getFee(), rate.isEnabled());
	}
}
