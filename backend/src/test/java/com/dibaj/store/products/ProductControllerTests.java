package com.dibaj.store.products;

import java.math.BigDecimal;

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
class ProductControllerTests {

	@Autowired
	private ProductRepository products;

	@Autowired
	private ProductCatalogService catalog;

	private MockMvc mockMvc;

	private long activeProductId;

	private long inactiveProductId;

	@BeforeEach
	void setUp() {
		mockMvc = MockMvcBuilders.standaloneSetup(new ProductController(catalog)).build();
		products.deleteAll();

		Product scarf = new Product();
		scarf.setName("Scarf");
		scarf.setDescription("Soft scarf");
		scarf.setPrice(new BigDecimal("350.00"));
		scarf.setActive(true);

		ProductVariant red = new ProductVariant();
		red.setName("Red");
		red.setActive(true);
		scarf.addVariant(red);

		ProductVariant hidden = new ProductVariant();
		hidden.setName("Hidden");
		hidden.setActive(false);
		hidden.setSortOrder(1);
		scarf.addVariant(hidden);

		ProductImage image = new ProductImage();
		image.setUrl("/scarf.png");
		scarf.addImage(image);

		activeProductId = products.save(scarf).getId();

		Product inactive = new Product();
		inactive.setName("Inactive scarf");
		inactive.setPrice(new BigDecimal("200.00"));
		inactive.setActive(false);
		inactiveProductId = products.save(inactive).getId();
	}

	@Test
	void listsActiveProductsWithTheirImagesAndVariants() throws Exception {
		mockMvc.perform(get("/api/products"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(1))
				.andExpect(jsonPath("$[0].id").value(activeProductId))
				.andExpect(jsonPath("$[0].name").value("Scarf"))
				.andExpect(jsonPath("$[0].description").value("Soft scarf"))
				.andExpect(jsonPath("$[0].price").value(350.00))
				.andExpect(jsonPath("$[0].images[0].url").value("/scarf.png"))
				.andExpect(jsonPath("$[0].images[0].alt").value("Scarf"))
				.andExpect(jsonPath("$[0].variants.length()").value(1))
				.andExpect(jsonPath("$[0].variants[0].name").value("Red"));
	}

	@Test
	void getsActiveProductAndReturnsNotFoundForInactiveProduct() throws Exception {
		mockMvc.perform(get("/api/products/" + activeProductId))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.id").value(activeProductId));

		mockMvc.perform(get("/api/products/" + inactiveProductId))
				.andExpect(status().isNotFound());
	}

}
