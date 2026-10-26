package com.dibaj.store.products;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import org.springframework.web.multipart.MultipartFile;

import com.dibaj.store.products.AdminProductController.ProductWriteRequest;
import com.dibaj.store.products.AdminProductController.VariantRequest;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AdminProductService {

    private final ProductRepository products;
    private final ProductVariantRepository variants;
    private final ProductImageService productImages;

    @Transactional(readOnly = true)
    public List<AdminProductResponse> findAllProducts() {
        return products.findAllByOrderByIdAsc().stream()
            .map(AdminProductResponse::from)
            .toList();
    }

    @Transactional(readOnly = true)
    public AdminProductResponse findProduct(long id) {
        return AdminProductResponse.from(requireProduct(id));
    }

    @Transactional
    public AdminProductResponse createProduct(ProductWriteRequest request) {
        Product product = new Product();
        apply(product, request);
        return AdminProductResponse.from(products.save(product));
    }

    @Transactional
    public AdminProductResponse updateProduct(long id, ProductWriteRequest request) {
        Product product = requireProduct(id);
        apply(product, request);
        // Dirty checking: Hibernate writes the change when the transaction commits.
        return AdminProductResponse.from(product);
    }

    @Transactional
    public void setActive(long id, boolean active) {
        requireProduct(id).setActive(active);
    }

    // --- Variants ---

    @Transactional
    public void addVariant(long productId, VariantRequest request) {
        ProductVariant variant = new ProductVariant();
        variant.setProduct(requireProduct(productId));
        variant.setName(request.name());
        variant.setActive(request.isActive());
        variant.setSortOrder(request.sortOrder());
        variants.save(variant);
    }

    @Transactional
    public void updateVariant(long productId, long variantId, VariantRequest request) {
        ProductVariant variant = variants.findByIdAndProductId(variantId, productId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Variant not found"));
        variant.setName(request.name());
        variant.setActive(request.isActive());
        variant.setSortOrder(request.sortOrder());
    }

    @Transactional
    public void deleteVariant(long productId, long variantId) {
        // Silently ignores a variant that does not belong to this product, as before.
        variants.findByIdAndProductId(variantId, productId).ifPresent(variants::delete);
    }

    // --- Images ---

    @Transactional
    public void addImage(long productId, MultipartFile file, String altText, int sortOrder) {
        productImages.store(productId, file, altText, sortOrder);
    }

    @Transactional
    public void deleteImage(long productId, long imageId) {
        productImages.delete(productId, imageId);
    }

    private Product requireProduct(long id) {
        return products.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));
    }

    private void apply(Product product, ProductWriteRequest request) {
        product.setName(request.name());
        product.setDescription(request.description());
        product.setPrice(request.price());
        product.setActive(request.isActive());
    }
}
