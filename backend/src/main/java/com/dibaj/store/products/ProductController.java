package com.dibaj.store.products;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController {

	private final ProductCatalogService products;

	@GetMapping
	public List<ProductResponse> listActiveProducts() {
		return products.findActiveProducts();
	}

	@GetMapping("/{id}")
	public ProductResponse getActiveProduct(@PathVariable long id) {
		return products.findActiveProduct(id);
	}

}
