package com.dibaj.store.products;

import java.math.BigDecimal;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.server.ResponseStatusException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Uploaded photos are stored in PostgreSQL, served back, and deleted cleanly. */
@SpringBootTest
class ProductImageUploadTests {

	@Autowired
	private ProductImageService imageService;

	@Autowired
	private ProductRepository products;

	@Autowired
	private ProductImageRepository images;

	@Autowired
	private ProductImageDataRepository imageData;

	private long productId;

	@BeforeEach
	void setUp() {
		products.deleteAll();

		Product product = new Product();
		product.setName("Scarf");
		product.setPrice(new BigDecimal("350.00"));
		product.setActive(true);
		productId = products.save(product).getId();
	}

	@Test
	void storesAnUploadedImageAndServesItsBytesBack() {
		byte[] bytes = new byte[] { (byte) 0x89, 'P', 'N', 'G', 1, 2, 3 };
		MockMultipartFile file = new MockMultipartFile("file", "scarf.png", "image/png", bytes);

		imageService.store(productId, file, "شال أحمر", 0);

		ProductImage image = images.findByProductIdOrderBySortOrderAscIdAsc(productId).getFirst();
		assertThat(image.getContentType()).isEqualTo("image/png");
		assertThat(image.getByteSize()).isEqualTo(bytes.length);
		assertThat(image.getOriginalFilename()).isEqualTo("scarf.png");
		assertThat(image.getAltText()).isEqualTo("شال أحمر");
		assertThat(image.effectiveUrl()).isEqualTo("/api/images/" + image.getId());
		assertThat(imageData.findById(image.getId())).isPresent();

		ProductImageService.StoredImage stored = imageService.load(image.getId());
		assertThat(stored.contentType()).isEqualTo("image/png");
		assertThat(stored.data()).isEqualTo(bytes);
	}

	@Test
	void rejectsUnsupportedTypesAndOversizedFiles() {
		MockMultipartFile pdf = new MockMultipartFile("file", "terms.pdf", "application/pdf", new byte[] { 1 });
		assertThatThrownBy(() -> imageService.store(productId, pdf, null, 0))
			.isInstanceOfSatisfying(ResponseStatusException.class,
				ex -> assertThat(ex.getStatusCode().value()).isEqualTo(400));

		byte[] tooBig = new byte[(int) ProductImageService.MAX_BYTES + 1];
		MockMultipartFile huge = new MockMultipartFile("file", "huge.png", "image/png", tooBig);
		assertThatThrownBy(() -> imageService.store(productId, huge, null, 0))
			.isInstanceOfSatisfying(ResponseStatusException.class,
				ex -> assertThat(ex.getStatusCode().value()).isEqualTo(400));

		MockMultipartFile empty = new MockMultipartFile("file", "empty.png", "image/png", new byte[0]);
		assertThatThrownBy(() -> imageService.store(productId, empty, null, 0))
			.isInstanceOfSatisfying(ResponseStatusException.class,
				ex -> assertThat(ex.getStatusCode().value()).isEqualTo(400));

		assertThat(images.findByProductIdOrderBySortOrderAscIdAsc(productId)).isEmpty();
	}

	@Test
	void deletesTheImageAndItsStoredBytes() {
		byte[] bytes = new byte[] { 'J', 'P', 'G' };
		imageService.store(productId, new MockMultipartFile("file", "a.jpg", "image/jpeg", bytes), null, 0);

		ProductImage image = images.findByProductIdOrderBySortOrderAscIdAsc(productId).getFirst();
		imageService.delete(productId, image.getId());

		assertThat(images.findByProductIdOrderBySortOrderAscIdAsc(productId)).isEmpty();
		assertThat(imageData.findById(image.getId())).isEmpty();
		assertThatThrownBy(() -> imageService.load(image.getId()))
			.isInstanceOfSatisfying(ResponseStatusException.class,
				ex -> assertThat(ex.getStatusCode().value()).isEqualTo(404));
	}
}
