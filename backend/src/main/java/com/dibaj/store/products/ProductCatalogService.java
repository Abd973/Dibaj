package com.dibaj.store.products;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProductCatalogService {

	private final ProductRepository products;

	@Transactional(readOnly = true)
	public List<ProductResponse> findActiveProducts() {
		return products.findByActiveTrueOrderByIdAsc().stream()
				.map(ProductResponse::from)
				.toList();
	}

	@Transactional(readOnly = true)
	public ProductResponse findActiveProduct(long id) {
		return products.findByIdAndActiveTrue(id)
				.map(ProductResponse::from)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));
	}

}
