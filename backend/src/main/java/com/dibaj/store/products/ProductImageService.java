package com.dibaj.store.products;

import java.io.IOException;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import lombok.RequiredArgsConstructor;

/** Stores product photos in PostgreSQL and serves their bytes back. */
@Service
@RequiredArgsConstructor
public class ProductImageService {

    /** Rejected above this size so a huge upload cannot exhaust memory or the database. */
    static final long MAX_BYTES = 5L * 1024 * 1024;

    private static final Set<String> ALLOWED_CONTENT_TYPES =
        Set.of("image/jpeg", "image/png", "image/webp", "image/gif");

    private final ProductRepository products;
    private final ProductImageRepository images;
    private final ProductImageDataRepository imageData;

    @Transactional
    public void store(long productId, MultipartFile file, String altText, int sortOrder) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Image file is required");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Image must be 5MB or smaller");
        }

        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_CONTENT_TYPES.contains(contentType)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Unsupported image type. Use JPEG, PNG, WebP or GIF");
        }

        Product product = products.findById(productId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));

        ProductImage image = new ProductImage();
        image.setProduct(product);
        image.setAltText(altText != null && !altText.isBlank() ? altText.trim() : null);
        image.setSortOrder(sortOrder);
        image.setContentType(contentType);
        image.setByteSize((int) file.getSize());
        image.setOriginalFilename(safeFileName(file.getOriginalFilename()));
        images.save(image);

        ProductImageData data = new ProductImageData();
        data.setImageId(image.getId());
        data.setData(readBytes(file));
        imageData.save(data);
    }

    @Transactional
    public void delete(long productId, long imageId) {
        images.findByIdAndProductId(imageId, productId).ifPresent(image -> {
            // Delete the bytes explicitly; the schema's ON DELETE CASCADE is a safety net.
            imageData.deleteById(image.getId());
            images.delete(image);
        });
    }

    /** Reads an uploaded image's bytes and content type for the public endpoint. */
    @Transactional(readOnly = true)
    public StoredImage load(long imageId) {
        ProductImage image = images.findById(imageId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Image not found"));
        ProductImageData data = imageData.findById(imageId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Image not found"));

        String contentType = image.getContentType() != null
            ? image.getContentType()
            : "application/octet-stream";
        return new StoredImage(contentType, data.getData());
    }

    private static byte[] readBytes(MultipartFile file) {
        try {
            return file.getBytes();
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Could not read the image file");
        }
    }

    private static String safeFileName(String originalFilename) {
        String cleaned = StringUtils.cleanPath(originalFilename != null ? originalFilename : "image");
        return cleaned.length() > 255 ? cleaned.substring(cleaned.length() - 255) : cleaned;
    }

    public record StoredImage(String contentType, byte[] data) {
    }
}
