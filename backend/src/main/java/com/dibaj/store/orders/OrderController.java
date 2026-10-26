package com.dibaj.store.orders;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    // Public: customer submits an order
    @PostMapping("/orders")
    @ResponseStatus(HttpStatus.CREATED)
    public OrderConfirmation placeOrder(@Valid @RequestBody PlaceOrderRequest request) {
        String reference = orderService.placeOrder(request);
        return new OrderConfirmation(reference);
    }

    // Admin: list all orders
    @GetMapping("/admin/orders")
    public List<OrderSummary> listOrders() {
        return orderService.listOrders();
    }

    // Admin: get full order detail
    @GetMapping("/admin/orders/{id}")
    public OrderDetail getOrder(@PathVariable long id) {
        return orderService.getOrder(id);
    }

    // Admin: update order status
    @PutMapping("/admin/orders/{id}/status")
    public void updateStatus(@PathVariable long id, @Valid @RequestBody UpdateStatusRequest request) {
        orderService.updateStatus(id, request.status());
    }

    public record OrderConfirmation(String orderReference) {}

    public record UpdateStatusRequest(
        @NotBlank
        @Pattern(regexp = "NEW|CONFIRMED|PREPARING|SHIPPED|DELIVERED|CANCELLED",
                 message = "Invalid status")
        String status
    ) {}
}
