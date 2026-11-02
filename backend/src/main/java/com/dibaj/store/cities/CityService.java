package com.dibaj.store.cities;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.dibaj.store.shipping.ShippingRateRepository;

import lombok.RequiredArgsConstructor;

/**
 * Admin rules for the delivery-city catalog.
 *
 * The catalog is reference data only: nothing here touches shipping fees, which
 * stay on {@code shipping_rates}. Placing an order never reads this service —
 * an unknown city name typed by the customer is accepted by the order flow.
 */
@Service
@RequiredArgsConstructor
public class CityService {

	private static final int MAX_NAME_LENGTH = 120;

	private final CityRepository cities;
	private final ShippingRateRepository shippingRates;

	/** All cities of a governorate, hidden ones included, in display order. */
	@Transactional(readOnly = true)
	public List<City> listAll(String governorate) {
		String name = trimToEmpty(governorate);
		if (name.isEmpty()) {
			return List.of();
		}
		return cities.findByGovernorateOrderBySortOrderAscNameAsc(name);
	}

	@Transactional
	public City create(String governorate, String name) {
		String gov = requireKnownGovernorate(governorate);
		String cityName = requireValidName(name);

		if (cities.existsByGovernorateAndName(gov, cityName)) {
			throw conflict(cityName);
		}

		City city = new City();
		city.setGovernorate(gov);
		city.setName(cityName);
		city.setSortOrder(nextSortOrder(gov));
		city.setEnabled(true);
		return cities.save(city);
	}

	@Transactional
	public City update(long id, String name, boolean enabled) {
		City city = find(id);
		String cityName = requireValidName(name);

		if (cities.existsByGovernorateAndNameAndIdNot(city.getGovernorate(), cityName, city.getId())) {
			throw conflict(cityName);
		}

		city.setName(cityName);
		city.setEnabled(enabled);
		return cities.save(city);
	}

	/**
	 * Moves a city one place up or down in its governorate's list.
	 *
	 * The whole list is renumbered first and then the two neighbours are swapped,
	 * so the move is visible even if two rows happen to share a sort_order (which
	 * a hand-edited database can produce). Moving past either end is a no-op.
	 */
	@Transactional
	public void move(long id, String direction) {
		boolean up;
		if ("up".equalsIgnoreCase(direction)) {
			up = true;
		} else if ("down".equalsIgnoreCase(direction)) {
			up = false;
		} else {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "اتجاه غير معروف.");
		}

		City city = find(id);
		List<City> ordered = cities.findByGovernorateOrderBySortOrderAscNameAsc(city.getGovernorate());
		int index = ordered.indexOf(city);
		int target = up ? index - 1 : index + 1;
		if (target < 0 || target >= ordered.size()) {
			return;
		}

		for (int i = 0; i < ordered.size(); i++) {
			ordered.get(i).setSortOrder(i + 1);
		}
		City other = ordered.get(target);
		int sortOrder = city.getSortOrder();
		city.setSortOrder(other.getSortOrder());
		other.setSortOrder(sortOrder);

		cities.saveAll(ordered);
	}

	/**
	 * Removes a city from the list. Safe: orders keep the city name as text, so
	 * no historical order is affected. The seller usually only needs to hide a
	 * city — deleting is for mistakes.
	 */
	@Transactional
	public void delete(long id) {
		cities.delete(find(id));
	}

	private City find(long id) {
		return cities.findById(id)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "المدينة غير موجودة."));
	}

	private String requireKnownGovernorate(String governorate) {
		String gov = trimToEmpty(governorate);
		if (gov.isEmpty()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "يرجى اختيار المحافظة.");
		}
		if (!shippingRates.existsByGovernorate(gov)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "المحافظة غير معروفة.");
		}
		return gov;
	}

	private String requireValidName(String name) {
		String cityName = trimToEmpty(name);
		if (cityName.isEmpty()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "يرجى إدخال اسم المدينة أو المركز.");
		}
		if (cityName.length() > MAX_NAME_LENGTH) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
				"اسم المدينة أطول من المسموح (" + MAX_NAME_LENGTH + " حرفًا).");
		}
		return cityName;
	}

	/** New cities go to the bottom of the list; ordering is then managed by the seller. */
	private int nextSortOrder(String governorate) {
		return cities.findByGovernorateOrderBySortOrderAscNameAsc(governorate).stream()
			.mapToInt(City::getSortOrder)
			.max()
			.orElse(0) + 1;
	}

	private ResponseStatusException conflict(String name) {
		return new ResponseStatusException(HttpStatus.CONFLICT,
			"«" + name + "» مسجلة بالفعل في هذه المحافظة.");
	}

	private static String trimToEmpty(String value) {
		return value == null ? "" : value.trim();
	}
}
