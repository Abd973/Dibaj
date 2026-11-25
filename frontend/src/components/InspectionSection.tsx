import { marketing } from '../config';
import './InspectionSection.css';

/**
 * «سياسة الاستلام والشحن» — shown after the products on both category pages.
 *
 * A heading and one highlighted paragraph only, matching the home page's policy
 * entry so the customer meets the same reassurance in both places. The paragraph
 * also carries the expected delivery window, since the category pages do not
 * have a separate «الشحن» section.
 */
export default function InspectionSection() {
  const policy = marketing.receivingPolicy;
  const inspection = policy.steps[0];
  const shipping = policy.steps[1];

  return (
    <section className="section inspection" aria-labelledby="inspection-title">
      <div className="container">
        <div className="inspection__panel">
          <h2 id="inspection-title" className="inspection__title">
            {policy.title}
          </h2>

          <p className="inspection__policy">
            {inspection.note}
            <br />
            {shipping.note}
          </p>
        </div>
      </div>
    </section>
  );
}
