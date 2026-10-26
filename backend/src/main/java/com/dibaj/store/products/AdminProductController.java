package com.dibaj.store.products;

import java.math.BigDecimal;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/products")
@RequiredArgsConstructor
public class AdminProductController {

    private final AdminProductService adminProducts;

    @GetMapping
    public List<AdminProductResponse> listAll() {
        return adminProducts.findAllProducts();
    }

    @GetMapping("/{id}")
    public AdminProductResponse getOne(@PathVariable long id) {
        return adminProducts.findProduct(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AdminProductResponse create(@Valid @RequestBody ProductWriteRequest request) {
        return adminProducts.createProduct(request);
    }

    @PutMapping("/{id}")
    public AdminProductResponse update(@PathVariable long id, @Valid @RequestBody ProductWriteRequest request) {
        return adminProducts.updateProduct(id, request);
    }

    @PatchMapping("/{id}/active")
    public void setActive(@PathVariable long id, @RequestBody ActiveRequest request) {
        adminProducts.setActive(id, request.active());
    }

    // --- Variants ---

    @PostMapping("/{productId}/variants")
    @ResponseStatus(HttpStatus.CREATED)
    public void addVariant(@PathVariable long productId, @Valid @RequestBody VariantRequest request) {
        adminProducts.addVariant(productId, request);
    }

    @PutMapping("/{productId}/variants/{variantId}")
    public void updateVariant(@PathVariable long productId, @PathVariable long variantId,
                              @Valid @RequestBody VariantRequest request) {
        adminProducts.updateVariant(productId, variantId, request);
    }

    @DeleteMapping("/{productId}/variants/{variantId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteVariant(@PathVariable long productId, @PathVariable long variantId) {
        adminProducts.deleteVariant(productId, variantId);
    }

    // --- Images ---

    @PostMapping(value = "/{productId}/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public void addImage(@PathVariable long productId,
                         @RequestPart("file") MultipartFile file,
                         @RequestParam(required = false) String altText,
                         @RequestParam(defaultValue = "0") int sortOrder) {
        adminProducts.addImage(productId, file, altText, sortOrder);
    }

    @DeleteMapping("/{productId}/images/{imageId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteImage(@PathVariable long productId, @PathVariable long imageId) {
        adminProducts.deleteImage(productId, imageId);
    }

    // --- Request DTOs ---

    public record ProductWriteRequest(
        @NotBlank @Size(max = 200) String name,
        String description,
        @NotNull @DecimalMin("0") BigDecimal price,
        boolean isActive
    ) {}

    public record ActiveRequest(boolean active) {}

    public record VariantRequest(
        @NotBlank @Size(max = 100) String name,
        boolean isActive,
        int sortOrder
    ) {}

}
