package com.dibaj.store.products;

import java.time.Duration;

import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import lombok.RequiredArgsConstructor;

/** Public endpoint for uploaded product photos (no authentication: they are storefront images). */
@RestController
@RequestMapping("/api/images")
@RequiredArgsConstructor
public class ProductImageController {

    private final ProductImageService imageService;

    @GetMapping("/{id}")
    public ResponseEntity<byte[]> get(@PathVariable long id) {
        ProductImageService.StoredImage image = imageService.load(id);

        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType(image.contentType()))
            // Ids never change their bytes, so browsers and CDNs may cache them.
            .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePublic())
            .body(image.data());
    }
}
