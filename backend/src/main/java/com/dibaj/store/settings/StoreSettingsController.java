package com.dibaj.store.settings;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class StoreSettingsController {

    private final StoreSettingsRepository storeSettings;

    // Public: the order form needs this to show the free-shipping badge
    @GetMapping("/store-settings/free-shipping-threshold")
    public ThresholdResponse getThreshold() {
        int minItems = storeSettings.findById(StoreSettings.SINGLETON_ID)
            .map(StoreSettings::getFreeShippingMinItems)
            .orElse(0);
        return new ThresholdResponse(minItems);
    }

    // Admin: update the free-shipping threshold (0 = disabled)
    @PutMapping("/admin/store-settings/free-shipping-threshold")
    public void updateThreshold(@Valid @RequestBody UpdateThresholdRequest request) {
        StoreSettings settings = storeSettings.findById(StoreSettings.SINGLETON_ID)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Store settings not found"));
        settings.setFreeShippingMinItems(request.minItems());
        storeSettings.save(settings);
    }

    public record ThresholdResponse(int minItems) {}
    public record UpdateThresholdRequest(@NotNull @Min(0) Integer minItems) {}
}
