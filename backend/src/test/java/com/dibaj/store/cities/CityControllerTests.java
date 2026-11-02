package com.dibaj.store.cities;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
class CityControllerTests {

	@Autowired
	private CityRepository cities;

	private MockMvc mockMvc;

	@BeforeEach
	void setUp() {
		mockMvc = MockMvcBuilders.standaloneSetup(new CityController(cities)).build();
		cities.deleteAll();

		add("القاهرة", "المعادي", 2, true);
		add("القاهرة", "مدينة نصر", 1, true);
		add("القاهرة", "حلوان", 3, false);   // hidden by the seller
		add("الجيزة", "الدقي", 1, true);     // another governorate
	}

	private void add(String governorate, String name, int sortOrder, boolean enabled) {
		City city = new City();
		city.setGovernorate(governorate);
		city.setName(name);
		city.setSortOrder(sortOrder);
		city.setEnabled(enabled);
		cities.save(city);
	}

	@Test
	void listsOnlyEnabledCitiesOfTheRequestedGovernorateInOrder() throws Exception {
		mockMvc.perform(get("/api/cities").param("governorate", "القاهرة"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.length()").value(2))
			.andExpect(jsonPath("$[0].name").value("مدينة نصر"))
			.andExpect(jsonPath("$[1].name").value("المعادي"));
	}

	@Test
	void unknownGovernorateReturnsEmptyList() throws Exception {
		mockMvc.perform(get("/api/cities").param("governorate", "أتلانتس"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.length()").value(0));
	}

	@Test
	void blankGovernorateReturnsEmptyListInsteadOfErroring() throws Exception {
		mockMvc.perform(get("/api/cities").param("governorate", "  "))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.length()").value(0));
	}
}
