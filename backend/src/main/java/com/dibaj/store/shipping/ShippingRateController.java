package com.dibaj.store.shipping;

import java.math.BigDecimal;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ShippingRateController {

    private final ShippingRateRepository shippingRates;

    // Public: the order form needs to display fees per governorate
    @GetMapping("/shipping-rates")
    public List<ShippingRateResponse> listEnabled() {
        return shippingRates.findByEnabledTrueOrderByGovernorateAsc().stream()
            .map(ShippingRateResponse::from)
            .toList();
    }

    // Admin: see all rates including disabled ones
    @GetMapping("/admin/shipping-rates")
    public List<ShippingRateResponse> listAll() {
        return shippingRates.findAllByOrderByGovernorateAsc().stream()
            .map(ShippingRateResponse::from)
            .toList();
    }

    // Admin: update a single governorate's fee or availability
    @PutMapping("/admin/shipping-rates/{id}")
    public void update(@PathVariable long id, @Valid @RequestBody UpdateRateRequest request) {
        ShippingRate rate = shippingRates.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Shipping rate not found"));
        rate.setFee(request.fee());
        rate.setEnabled(request.isEnabled());
        shippingRates.save(rate);
    }

    public record UpdateRateRequest(
        @NotNull @DecimalMin("0") BigDecimal fee,
        boolean isEnabled
    ) {}
}
