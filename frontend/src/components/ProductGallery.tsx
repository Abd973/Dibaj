import { useState } from 'react';
import type { ProductImage } from '../types/product';
import { resolveImageUrl } from '../lib/api';
import './ProductGallery.css';

interface ProductGalleryProps {
  images: ProductImage[];
  productName: string;
}

/**
 * Main photo plus thumbnails. The parent renders this with `key={product.id}`
 * so the selected photo resets when the customer opens another product.
 */
export default function ProductGallery({ images, productName }: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const currentImage = images[activeIndex] ?? images[0];

  return (
    <div className="product-gallery">
      <div className="product-gallery__main">
        <img
          src={currentImage ? resolveImageUrl(currentImage.url) : '/product-placeholder.svg'}
          alt={currentImage?.alt ?? productName}
        />
      </div>

      {images.length > 1 && (
        <ul className="product-gallery__thumbs">
          {images.map((image, index) => (
            <li key={`${image.url}-${index}`}>
              <button
                type="button"
                className={'product-gallery__thumb' + (index === activeIndex ? ' is-active' : '')}
                aria-label={`عرض الصورة ${index + 1}`}
                aria-pressed={index === activeIndex}
                onClick={() => setActiveIndex(index)}
              >
                <img src={resolveImageUrl(image.url)} alt="" loading="lazy" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
