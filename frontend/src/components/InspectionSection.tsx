import { marketing } from '../config';
import './InspectionSection.css';

/**
 * «سياسة الاستلام والشحن» — the seller's promise about inspecting the order
 * before paying and how delivery works. Shown after the products on the home
 * page and on both category pages, so the customer meets it before ordering.
 */
export default function InspectionSection() {
  const policy = marketing.receivingPolicy;

  return (
    <section className="section inspection" aria-labelledby="inspection-title">
      <div className="container">
        <div className="inspection__panel">
          <span className="eyebrow">قبل ما تستلم</span>

          <h2 id="inspection-title" className="inspection__title">
            {policy.title}
          </h2>

          <p className="inspection__lead">{policy.intro}</p>

          <ol className="inspection__steps">
            {policy.steps.map((step, index) => (
              <li key={step.title} className="inspection__step">
                <span className="inspection__num" aria-hidden="true">
                  {index + 1}
                </span>
                <div className="inspection__step-body">
                  <h3 className="inspection__step-title">{step.title}</h3>
                  <p className="inspection__step-text">{step.text}</p>
                  <p className="inspection__note">
                    <span className="inspection__check" aria-hidden="true">
                      ✓
                    </span>
                    {step.note}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
