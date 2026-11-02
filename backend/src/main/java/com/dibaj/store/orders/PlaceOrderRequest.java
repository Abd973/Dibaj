package com.dibaj.store.orders;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record PlaceOrderRequest(
    @NotNull Long productId,
    Long variantId,               // optional — null if product has no variants

    @Min(1) int quantity,

    @NotBlank String customerName,

    // Egyptian phone: 11 digits, English numerals
    @NotBlank @Pattern(regexp = "^\\d{11}$", message = "Phone must be 11 digits") String customerPhone,

    // Optional second phone — same rule if provided
    @Pattern(regexp = "^\\d{11}$", message = "Alt phone must be 11 digits") String customerPhoneAlt,

    @NotBlank @Size(max = 100) String governorate,

    // One of the city names offered for that governorate, or the free text the
    // customer typed after choosing "غير ذلك". Never used for pricing.
    @NotBlank @Size(max = 120) String city,

    @NotBlank String deliveryAddress,
    String notes                  // optional
) {}
