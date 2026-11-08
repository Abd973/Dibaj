import { marketing } from '../config';
import './InspectionSection.css';

/**
 * «سياسة الاستلام والمعاينة» — the seller's promise about inspecting the order
 * before paying, shown directly after the products so the customer sees it
 * before reaching the order form.
 */
export default function InspectionSection() {
  return (
    <section className="section inspection" aria-labelledby="inspection-title">
      <div className="container">
        <div className="inspection__panel">
          <h2 id="inspection-title" className="inspection__title">
            {marketing.receivingPolicy.title}
          </h2>

          <p className="inspection__lead">{marketing.receivingPolicy.inspection}</p>

          <p className="inspection__note">
            <span className="inspection__check" aria-hidden="true">
              ✓
            </span>
            {marketing.receivingPolicy.noShippingFeeOnMismatch}
          </p>
        </div>
      </div>
    </section>
  );
}
