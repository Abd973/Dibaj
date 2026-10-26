package com.dibaj.store.orders;

import java.math.BigDecimal;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.web.server.ResponseStatusException;

import com.dibaj.store.products.Product;
import com.dibaj.store.products.ProductRepository;
import com.dibaj.store.settings.StoreSettings;
import com.dibaj.store.settings.StoreSettingsRepository;
import com.dibaj.store.shipping.ShippingRate;
import com.dibaj.store.shipping.ShippingRateRepository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Covers the server-side money rules that the JPA refactor touched: prices and
 * shipping are recalculated from the database, the free-shipping promotion is
 * applied by quantity, and the order keeps an immutable snapshot.
 */
@SpringBootTest
class OrderServiceTests {

	private static final String CAIRO = "القاهرة";

	@Autowired
	private OrderService orderService;

	@Autowired
	private OrderRepository orders;

	@Autowired
	private ProductRepository products;

	@Autowired
	private ShippingRateRepository shippingRates;

	@Autowired
	private StoreSettingsRepository storeSettings;

	private long productId;

	@BeforeEach
	void setUp() {
		orders.deleteAll();
		products.deleteAll();
		shippingRates.deleteAll();
		storeSettings.deleteAll();

		Product scarf = new Product();
		scarf.setName("Scarf");
		scarf.setPrice(new BigDecimal("350.00"));
		scarf.setActive(true);
		productId = products.save(scarf).getId();

		ShippingRate cairo = new ShippingRate();
		cairo.setGovernorate(CAIRO);
		cairo.setFee(new BigDecimal("50.00"));
		cairo.setEnabled(true);
		shippingRates.save(cairo);

		StoreSettings settings = new StoreSettings();
		settings.setId(StoreSettings.SINGLETON_ID);
		settings.setFreeShippingMinItems(3);
		storeSettings.save(settings);
	}

	@Test
	void calculatesTotalsOnTheServerAndSnapshotsTheItem() {
		String reference = orderService.placeOrder(request(productId, 2, CAIRO));

		List<OrderSummary> summaries = orderService.listOrders();
		assertThat(summaries).hasSize(1);
		OrderSummary summary = summaries.getFirst();
		assertThat(summary.orderReference()).isEqualTo(reference);
		assertThat(summary.status()).isEqualTo(Order.STATUS_NEW);
		assertThat(summary.total()).isEqualByComparingTo("750.00");

		OrderDetail detail = orderService.getOrder(summary.id());
		assertThat(detail.subtotal()).isEqualByComparingTo("700.00");
		assertThat(detail.shippingFee()).isEqualByComparingTo("50.00");
		assertThat(detail.total()).isEqualByComparingTo("750.00");
		assertThat(detail.governorate()).isEqualTo(CAIRO);

		assertThat(detail.items()).hasSize(1);
		OrderDetail.OrderItemDetail item = detail.items().getFirst();
		assertThat(item.productName()).isEqualTo("Scarf");
		assertThat(item.unitPrice()).isEqualByComparingTo("350.00");
		assertThat(item.quantity()).isEqualTo(2);
		assertThat(item.lineTotal()).isEqualByComparingTo("700.00");
	}

	@Test
	void appliesFreeShippingWhenQuantityReachesTheThreshold() {
		orderService.placeOrder(request(productId, 3, CAIRO));

		OrderDetail detail = orderService.getOrder(orderService.listOrders().getFirst().id());
		assertThat(detail.subtotal()).isEqualByComparingTo("1050.00");
		assertThat(detail.shippingFee()).isEqualByComparingTo("0.00");
		assertThat(detail.total()).isEqualByComparingTo("1050.00");
	}

	@Test
	void rejectsInactiveProductUnavailableGovernorateAndInvalidQuantity() {
		Product inactive = new Product();
		inactive.setName("Inactive scarf");
		inactive.setPrice(new BigDecimal("200.00"));
		inactive.setActive(false);
		long inactiveId = products.save(inactive).getId();

		assertThatThrownBy(() -> orderService.placeOrder(request(inactiveId, 1, CAIRO)))
			.isInstanceOfSatisfying(ResponseStatusException.class,
				ex -> assertThat(ex.getStatusCode().value()).isEqualTo(422));

		assertThatThrownBy(() -> orderService.placeOrder(request(productId, 1, "الإسكندرية")))
			.isInstanceOfSatisfying(ResponseStatusException.class,
				ex -> assertThat(ex.getStatusCode().value()).isEqualTo(422));

		assertThatThrownBy(() -> orderService.placeOrder(request(productId, 0, CAIRO)))
			.isInstanceOfSatisfying(ResponseStatusException.class,
				ex -> assertThat(ex.getStatusCode().value()).isEqualTo(422));

		assertThat(orders.findAll()).isEmpty();
	}

	private PlaceOrderRequest request(long productId, int quantity, String governorate) {
		return new PlaceOrderRequest(
			productId,
			null,
			quantity,
			"أحمد علي",
			"01012345678",
			null,
			governorate,
			"مدينة نصر",
			"شارع 9، عمارة 4",
			null);
	}
}
