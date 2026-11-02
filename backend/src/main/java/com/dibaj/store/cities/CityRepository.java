package com.dibaj.store.cities;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CityRepository extends JpaRepository<City, Long> {

	/** The order form only ever needs the visible cities of one governorate, already ordered. */
	List<City> findByGovernorateAndEnabledTrueOrderBySortOrderAscNameAsc(String governorate);

	/** Admin view: hidden cities are included, so they can be re-enabled. */
	List<City> findByGovernorateOrderBySortOrderAscNameAsc(String governorate);

	boolean existsByGovernorateAndName(String governorate, String name);

	/** Renaming a city must not collide with a sibling, but keeping its own name is fine. */
	boolean existsByGovernorateAndNameAndIdNot(String governorate, String name, Long id);
}
