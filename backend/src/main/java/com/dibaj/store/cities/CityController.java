package com.dibaj.store.cities;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/cities")
@RequiredArgsConstructor
public class CityController {

	private final CityRepository cities;

	/**
	 * Public: the order form asks for the cities of the governorate the customer
	 * picked. An unknown or blank governorate simply returns an empty list — the
	 * customer can still type a place name by choosing "غير ذلك" in the form.
	 */
	@GetMapping
	public List<CityResponse> listByGovernorate(@RequestParam String governorate) {
		String name = governorate.trim();
		if (name.isEmpty()) {
			return List.of();
		}
		return cities.findByGovernorateAndEnabledTrueOrderBySortOrderAscNameAsc(name).stream()
			.map(CityResponse::from)
			.toList();
	}

	/** Only what the form needs; the entity stays out of the public contract. */
	public record CityResponse(Long id, String name) {

		static CityResponse from(City city) {
			return new CityResponse(city.getId(), city.getName());
		}
	}
}
