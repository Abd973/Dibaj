package com.dibaj.store.orders;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record OrderDetail(
    Long id,
    String orderReference,
    String customerName,
    String customerPhone,
    String customerPhoneAlt,
    String governorate,
    String city,
    String deliveryAddress,
    String notes,
    BigDecimal subtotal,
    BigDecimal shippingFee,
    BigDecimal total,
    String status,
    Instant createdAt,
    List<OrderItemDetail> items
) {
    /** Maps an order and its snapshotted items; must run while the items are still loadable. */
    static OrderDetail from(Order order) {
        List<OrderItemDetail> items = order.getItems().stream()
            .map(item -> new OrderItemDetail(
                item.getProductName(),
                item.getVariantName(),
                item.getUnitPrice(),
                item.getQuantity(),
                item.getLineTotal()))
            .toList();

        return new OrderDetail(
            order.getId(),
            order.getOrderReference(),
            order.getCustomerName(),
            order.getCustomerPhone(),
            order.getCustomerPhoneAlt(),
            order.getGovernorate(),
            order.getCity(),
            order.getDeliveryAddress(),
            order.getNotes(),
            order.getSubtotal(),
            order.getShippingFee(),
            order.getTotal(),
            order.getStatus(),
            order.getCreatedAt(),
            items
        );
    }

    public record OrderItemDetail(
        String productName,
        String variantName,
        BigDecimal unitPrice,
        int quantity,
        BigDecimal lineTotal
    ) {}
}
