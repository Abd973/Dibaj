import { marketing } from '../config';
import './VariantsShowcase.css';

/**
 * «الألوان المتاحة» — the seller's colour-range photo, shown between the
 * catalogue and the receiving policy. The image already carries its own Arabic
 * colour labels, so it is displayed whole (never cropped) and the alt text
 * repeats the colours for screen readers.
 */
export default function VariantsShowcase() {
  return (
    <section id="variants" className="section variants" aria-labelledby="variants-title">
      <div className="container">
        <h2 id="variants-title" className="variants__title">
          {marketing.variants.title}
        </h2>

        <figure className="variants__figure">
          <img
            className="variants__image"
            src={marketing.variants.image}
            alt={marketing.variants.alt}
            loading="lazy"
            decoding="async"
          />
        </figure>
      </div>
    </section>
  );
}
