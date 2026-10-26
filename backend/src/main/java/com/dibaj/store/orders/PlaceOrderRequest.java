package com.dibaj.store.orders;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record PlaceOrderRequest(
    @NotNull Long productId,
    Long variantId,               // optional — null if product has no variants

    @Min(1) int quantity,

    @NotBlank String customerName,

    // Egyptian phone: 11 digits, English numerals
    @NotBlank @Pattern(regexp = "^\\d{11}$", message = "Phone must be 11 digits") String customerPhone,

    // Optional second phone — same rule if provided
    @Pattern(regexp = "^\\d{11}$", message = "Alt phone must be 11 digits") String customerPhoneAlt,

    @NotBlank String governorate,
    @NotBlank String city,
    @NotBlank String deliveryAddress,
    String notes                  // optional
) {}
