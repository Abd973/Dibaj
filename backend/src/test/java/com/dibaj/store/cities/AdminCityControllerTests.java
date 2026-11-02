package com.dibaj.store.cities;

import java.math.BigDecimal;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.dibaj.store.shipping.ShippingRate;
import com.dibaj.store.shipping.ShippingRateRepository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
class AdminCityControllerTests {

	@Autowired
	private CityRepository cities;

	@Autowired
	private CityService cityService;

	@Autowired
	private ShippingRateRepository shippingRates;

	private MockMvc mockMvc;

	@BeforeEach
	void setUp() {
		cities.deleteAll();
		shippingRates.deleteAll();

		addRate("القاهرة");
		addRate("الجيزة");

		add("القاهرة", "مدينة نصر", 1, true);
		add("القاهرة", "المعادي", 2, true);
		add("القاهرة", "حلوان", 3, false);
		add("الجيزة", "الدقي", 1, true);
	}

	private void addRate(String governorate) {
		ShippingRate rate = new ShippingRate();
		rate.setGovernorate(governorate);
		rate.setFee(new BigDecimal("50"));
		rate.setEnabled(true);
		shippingRates.save(rate);
	}

	private void add(String governorate, String name, int sortOrder, boolean enabled) {
		City city = new City();
		city.setGovernorate(governorate);
		city.setName(name);
		city.setSortOrder(sortOrder);
		city.setEnabled(enabled);
		cities.save(city);
	}

	private String json(String governorate, String name) {
		return "{\"governorate\":\"" + governorate + "\",\"name\":\"" + name + "\"}";
	}

	@Test
	void adminListIncludesHiddenCitiesInDisplayOrder() throws Exception {
		mockMvc = MockMvcBuilders.standaloneSetup(new AdminCityController(cityService)).build();

		mockMvc.perform(get("/api/admin/cities").param("governorate", "القاهرة"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.length()").value(3))
			.andExpect(jsonPath("$[0].name").value("مدينة نصر"))
			.andExpect(jsonPath("$[2].name").value("حلوان"))
			.andExpect(jsonPath("$[2].isEnabled").value(false));
	}

	@Test
	void addingACityAppendsItToTheEndOfTheGovernorate() throws Exception {
		mockMvc = MockMvcBuilders.standaloneSetup(new AdminCityController(cityService)).build();

		mockMvc.perform(post("/api/admin/cities")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json("القاهرة", "  القاهرة الجديدة  ")))
			.andExpect(status().isCreated())
			.andExpect(jsonPath("$.name").value("القاهرة الجديدة"))
			.andExpect(jsonPath("$.sortOrder").value(4))
			.andExpect(jsonPath("$.isEnabled").value(true));

		// It shows up for customers right away, and stays inside its own governorate.
		assertThat(cities.findByGovernorateOrderBySortOrderAscNameAsc("القاهرة")).hasSize(4);
		assertThat(cities.findByGovernorateOrderBySortOrderAscNameAsc("الجيزة")).hasSize(1);
	}

	@Test
	void duplicateNameInTheSameGovernorateIsRejected() throws Exception {
		mockMvc = MockMvcBuilders.standaloneSetup(new AdminCityController(cityService)).build();

		mockMvc.perform(post("/api/admin/cities")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json("القاهرة", "المعادي")))
			.andExpect(status().isConflict());
	}

	@Test
	void theSameCityNameMayExistInTwoGovernorates() throws Exception {
		mockMvc = MockMvcBuilders.standaloneSetup(new AdminCityController(cityService)).build();

		mockMvc.perform(post("/api/admin/cities")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json("الجيزة", "المعادي")))
			.andExpect(status().isCreated());
	}

	@Test
	void unknownOrBlankGovernorateIsRejected() throws Exception {
		mockMvc = MockMvcBuilders.standaloneSetup(new AdminCityController(cityService)).build();

		mockMvc.perform(post("/api/admin/cities")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json("أتلانتس", "مدينة")))
			.andExpect(status().isBadRequest());

		mockMvc.perform(post("/api/admin/cities")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json("  ", "مدينة")))
			.andExpect(status().isBadRequest());
	}

	@Test
	void blankNameIsRejected() throws Exception {
		mockMvc = MockMvcBuilders.standaloneSetup(new AdminCityController(cityService)).build();

		mockMvc.perform(post("/api/admin/cities")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json("القاهرة", "   ")))
			.andExpect(status().isBadRequest());
	}

	@Test
	void renamingAndHidingACityKeepsItsPlace() throws Exception {
		mockMvc = MockMvcBuilders.standaloneSetup(new AdminCityController(cityService)).build();
		City city = cities.findByGovernorateOrderBySortOrderAscNameAsc("القاهرة").get(1);

		mockMvc.perform(put("/api/admin/cities/" + city.getId())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"name\":\"المعادي الجديدة\",\"isEnabled\":false}"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.name").value("المعادي الجديدة"))
			.andExpect(jsonPath("$.sortOrder").value(2))
			.andExpect(jsonPath("$.isEnabled").value(false));

		// Hidden from customers, still visible to the seller.
		assertThat(cities.findByGovernorateAndEnabledTrueOrderBySortOrderAscNameAsc("القاهرة"))
			.extracting(City::getName)
			.containsExactly("مدينة نصر");
	}

	@Test
	void renamingToASiblingsNameIsRejectedButKeepingItsOwnNameIsFine() throws Exception {
		mockMvc = MockMvcBuilders.standaloneSetup(new AdminCityController(cityService)).build();
		City city = cities.findByGovernorateOrderBySortOrderAscNameAsc("القاهرة").get(0);

		mockMvc.perform(put("/api/admin/cities/" + city.getId())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"name\":\"المعادي\",\"isEnabled\":true}"))
			.andExpect(status().isConflict());

		mockMvc.perform(put("/api/admin/cities/" + city.getId())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"name\":\"مدينة نصر\",\"isEnabled\":true}"))
			.andExpect(status().isOk());
	}

	@Test
	void movingSwapsNeighboursAndIgnoresTheEdges() throws Exception {
		mockMvc = MockMvcBuilders.standaloneSetup(new AdminCityController(cityService)).build();
		City first = cities.findByGovernorateOrderBySortOrderAscNameAsc("القاهرة").get(0);

		mockMvc.perform(put("/api/admin/cities/" + first.getId() + "/move")
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"direction\":\"down\"}"))
			.andExpect(status().isNoContent());

		assertThat(cities.findByGovernorateOrderBySortOrderAscNameAsc("القاهرة"))
			.extracting(City::getName)
			.containsExactly("المعادي", "مدينة نصر", "حلوان");

		// Already at the bottom: nothing changes, no error.
		City last = cities.findByGovernorateOrderBySortOrderAscNameAsc("القاهرة").get(2);
		mockMvc.perform(put("/api/admin/cities/" + last.getId() + "/move")
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"direction\":\"down\"}"))
			.andExpect(status().isNoContent());

		assertThat(cities.findByGovernorateOrderBySortOrderAscNameAsc("القاهرة"))
			.extracting(City::getName)
			.containsExactly("المعادي", "مدينة نصر", "حلوان");
	}

	@Test
	void unknownDirectionIsRejected() throws Exception {
		mockMvc = MockMvcBuilders.standaloneSetup(new AdminCityController(cityService)).build();
		City city = cities.findByGovernorateOrderBySortOrderAscNameAsc("القاهرة").get(0);

		mockMvc.perform(put("/api/admin/cities/" + city.getId() + "/move")
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"direction\":\"sideways\"}"))
			.andExpect(status().isBadRequest());
	}

	@Test
	void deletingACityRemovesItFromTheListAndUnknownIdsAre404() throws Exception {
		mockMvc = MockMvcBuilders.standaloneSetup(new AdminCityController(cityService)).build();
		City city = cities.findByGovernorateOrderBySortOrderAscNameAsc("القاهرة").get(0);

		mockMvc.perform(delete("/api/admin/cities/" + city.getId()))
			.andExpect(status().isNoContent());

		assertThat(cities.findByGovernorateOrderBySortOrderAscNameAsc("القاهرة"))
			.extracting(City::getName)
			.containsExactly("المعادي", "حلوان");

		mockMvc.perform(delete("/api/admin/cities/" + city.getId()))
			.andExpect(status().isNotFound());
	}

	@Test
	void updatingAnUnknownCityIs404() throws Exception {
		mockMvc = MockMvcBuilders.standaloneSetup(new AdminCityController(cityService)).build();

		mockMvc.perform(put("/api/admin/cities/999999")
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"name\":\"أي مكان\",\"isEnabled\":true}"))
			.andExpect(status().isNotFound());
	}
}
