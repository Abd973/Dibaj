package com.dibaj.store.orders;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.dibaj.store.products.Product;
import com.dibaj.store.products.ProductRepository;
import com.dibaj.store.products.ProductVariant;
import com.dibaj.store.products.ProductVariantRepository;
import com.dibaj.store.settings.StoreSettings;
import com.dibaj.store.settings.StoreSettingsRepository;
import com.dibaj.store.shipping.ShippingRateRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class OrderService {

    private static final DateTimeFormatter REF_FMT =
        DateTimeFormatter.ofPattern("yyMMdd").withZone(ZoneOffset.UTC);

    private final OrderRepository orders;
    private final ProductRepository products;
    private final ProductVariantRepository variants;
    private final ShippingRateRepository shippingRates;
    private final StoreSettingsRepository storeSettings;

    @Transactional
    public String placeOrder(PlaceOrderRequest request) {
        // 1. Load product — reject missing or inactive products
        Product product = products.findByIdAndActiveTrue(request.productId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, "Product not available"));

        // 2. Validate variant if provided
        ProductVariant variant = null;
        if (request.variantId() != null) {
            variant = variants.findByIdAndProductIdAndActiveTrue(request.variantId(), product.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, "Variant not available"));
        }

        // 3. Validate quantity
        if (request.quantity() < 1) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, "Quantity must be at least 1");
        }

        // 4. Load shipping fee — reject unavailable destinations
        BigDecimal shippingFee = shippingRates.findByGovernorateAndEnabledTrue(request.governorate())
            .map(rate -> rate.getFee())
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.UNPROCESSABLE_ENTITY, "Delivery to this governorate is not available"));

        // 5. Apply the seller-configured free-shipping promotion
        int threshold = storeSettings.findById(StoreSettings.SINGLETON_ID)
            .map(StoreSettings::getFreeShippingMinItems)
            .orElse(0);
        if (threshold > 0 && request.quantity() >= threshold) {
            shippingFee = BigDecimal.ZERO;
        }

        // 6. Recalculate totals on the server — never trust client values
        BigDecimal subtotal = product.getPrice().multiply(BigDecimal.valueOf(request.quantity()));
        BigDecimal total = subtotal.add(shippingFee);

        // 7. Build the order with its item snapshot and persist both in one transaction
        Order order = Order.builder()
            .orderReference(generateReference())
            .customerName(request.customerName())
            .customerPhone(request.customerPhone())
            .customerPhoneAlt(request.customerPhoneAlt())
            .governorate(request.governorate())
            .city(request.city())
            .deliveryAddress(request.deliveryAddress())
            .notes(request.notes())
            .subtotal(subtotal)
            .shippingFee(shippingFee)
            .total(total)
            .status(Order.STATUS_NEW)
            .build();

        order.addItem(OrderItem.builder()
            .productId(product.getId())
            .variantId(variant != null ? variant.getId() : null)
            .productName(product.getName())
            .variantName(variant != null ? variant.getName() : null)
            .unitPrice(product.getPrice())
            .quantity(request.quantity())
            .lineTotal(subtotal)
            .build());

        orders.save(order);
        return order.getOrderReference();
    }

    @Transactional(readOnly = true)
    public List<OrderSummary> listOrders() {
        return orders.findAllByOrderByCreatedAtDesc().stream()
            .map(OrderSummary::from)
            .toList();
    }

    @Transactional(readOnly = true)
    public OrderDetail getOrder(long id) {
        return orders.findById(id)
            .map(OrderDetail::from)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
    }

    @Transactional
    public void updateStatus(long id, String status) {
        Order order = orders.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
        order.setStatus(status);
    }

    private String generateReference() {
        String datePart = REF_FMT.format(Instant.now());
        int random = ThreadLocalRandom.current().nextInt(100_000, 999_999);
        return "ORD-" + datePart + "-" + random;
    }
}
