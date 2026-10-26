package com.dibaj.store.orders;

import java.math.BigDecimal;
import java.time.Instant;

public record OrderSummary(
    Long id,
    String orderReference,
    String customerName,
    String customerPhone,
    String governorate,
    BigDecimal total,
    String status,
    Instant createdAt
) {
    static OrderSummary from(Order order) {
        return new OrderSummary(
            order.getId(),
            order.getOrderReference(),
            order.getCustomerName(),
            order.getCustomerPhone(),
            order.getGovernorate(),
            order.getTotal(),
            order.getStatus(),
            order.getCreatedAt()
        );
    }
}
