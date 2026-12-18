
import { useLocation } from "react-router-dom";

const Contact = () => {
  const location = useLocation();

  const feedbackUrl =
    "https://script.google.com/macros/s/AKfycbxWXSSqV8kc7_UoY4fnyLKa2FR3Pij-RbBmsNjXhCajHGJck69oUPrFEXJsGgVx3EJN/exec";

  const whatsappNumber = "2349052297452";

  const selectedService = location.state?.service || "";

  const handleEnquiry = (event) => {
    event.preventDefault();

    const form = event.target;

    const name = form.name.value;
    const service = form.service.value;
    const bookingLocation = form.bookingLocation.value;
    const project = form.project.value;
    const budget = form.budget.value;
    const timeline = form.timeline.value;

    const message = `Hello Yung Mora, I'm interested in your services.

Name: ${name}
Service: ${service}
Booking Preference: ${bookingLocation}
Project Details: ${project}
Budget: ${budget || "Open to discussion"}
Timeline: ${timeline || "Flexible"}

I'd like to receive a quotation based on my project requirements. Please let me know the available options and payment arrangements.

Thank you.`;

    const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;

    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="contact-container">
      <h1>Contact Me</h1>
      <p>Let's make great music together</p>

      <div className="contact-info">
        <h2>Direct Contact</h2>
        <p><strong>Location:</strong> Lagos, Nigeria (Ikorodu)</p>
        <p><strong>Email:</strong> yungmoramuzik@gmail.com</p>
        <p><strong>Phone:</strong> +234 905 229 7452</p>
      </div>

      <div className="socials" style={{ marginTop: "30px" }}>
        <a
          href="https://www.youtube.com/@yungmora_420"
          target="_blank"
          rel="noopener noreferrer"
        >
          YouTube
        </a>
        {" | "}
        <a
          href="https://x.com/morazbeatz"
          target="_blank"
          rel="noopener noreferrer"
        >
          Twitter
        </a>
        {" | "}
        <a
          href="https://www.facebook.com/moraondbeat"
          target="_blank"
          rel="noopener noreferrer"
        >
          Facebook
        </a>
      </div>

      {/* Service Pricing */}
      <section className="feedback-section service-pricing-overview">
        <h2>Services & Starting Prices</h2>

        <div className="service-price-list">
          <div>
            <h3>Full Recording Session</h3>
            <strong>From ₦150,000</strong>
            <p>Negotiable based on session requirements.</p>
          </div>

          <div>
            <h3>Recording, Mixing & Mastering</h3>
            <strong>From ₦100,000 per song</strong>
            <p>Negotiable based on project scope and complexity.</p>
          </div>

          <div>
            <h3>Custom Music Production</h3>
            <strong>Custom Quotation</strong>
            <p>Pricing depends on the production and agreed deliverables.</p>
          </div>
        </div>

        <p className="pricing-disclaimer">
          These are starting reference prices, not fixed quotations.
          Final costs depend on your project requirements, location,
          duration, complexity and delivery expectations.
        </p>
      </section>

      {/* Project Enquiry */}
      <section className="feedback-section">
        <h2>Start a Project</h2>

        <p>
          Looking for beats, recording, mixing, mastering or full music
          production? Tell me about your project and receive a quotation
          tailored to your requirements.
        </p>

        <form onSubmit={handleEnquiry} className="client-enquiry-form">
          <input
            type="text"
            name="name"
            placeholder="Your Name or Artist Name"
            required
          />

          <select
            name="service"
            required
            defaultValue={selectedService}
          >
            <option value="" disabled>Select a Service</option>
            <option value="Beat Production">Beat Production</option>
            <option value="Recording Session">Full Recording Session</option>
            <option value="Mixing">Mixing</option>
            <option value="Mastering">Mastering</option>
            <option value="Mixing and Mastering">Mixing and Mastering</option>
            <option value="Recording, Mixing and Mastering">
              Recording, Mixing and Mastering
            </option>
            <option value="Full Music Production">Full Music Production</option>
            <option value="Other">Other</option>
          </select>

          <select name="bookingLocation" required defaultValue="">
            <option value="" disabled>
              Where would you like the service?
            </option>
            <option value="At Yung Mora's Studio">
              At Yung Mora's Studio
            </option>
            <option value="At My Location (On-site)">
              At My Location (On-site)
            </option>
            <option value="Remote Collaboration">
              Remote Collaboration
            </option>
          </select>

          <textarea
            name="project"
            placeholder="Tell me about your project, sound, number of songs, recording requirements or what you need..."
            rows="5"
            required
          />

          <input
            type="text"
            name="budget"
            placeholder="Your Budget (Optional)"
          />

          <input
            type="text"
            name="timeline"
            placeholder="When do you need the project? (Optional)"
          />

          <button type="submit">
            Request a Quotation on WhatsApp
          </button>
        </form>

        <p>
          Your enquiry will open in WhatsApp, where you can review
          and send your message. No booking is confirmed until the
          project details, quotation and payment arrangements are agreed.
        </p>
      </section>

      {/* Flexible Pricing Policy */}
      <section className="feedback-section service-pricing-note">
        <h2>Flexible Pricing for Independent Artists</h2>

        <p>
          Every music project is different. If you're working with
          a smaller budget, let's discuss a practical arrangement.
        </p>

        <p>
          Depending on your requirements, we can adjust the project
          scope, session duration, production arrangements or
          deliverables to suit your budget without compromising
          professional standards.
        </p>

        <p>
          Studio, on-location and remote services are available.
          Additional transport, equipment setup, accommodation
          and logistics costs may apply where necessary.
        </p>

        <p>
          All final quotations are agreed upon before work begins.
        </p>
      </section>

      {/* Booking and Payment Policy */}
      <section className="feedback-section service-payment-note">
        <h2>Booking & Payment Policy</h2>

        <ul>
          <li>
            A 50% deposit confirms your booking and reserves your time.
          </li>
          <li>
            For larger projects, milestone payments may be arranged,
            such as 50% upfront, 30% during production and 20%
            before final delivery.
          </li>
          <li>
            Simpler projects may use a 50/50 payment arrangement.
          </li>
          <li>
            Project scope, deliverables and included revisions
            are agreed before work begins.
          </li>
          <li>
            Additional revisions, extended sessions or changes
            outside the agreed scope may attract extra charges.
          </li>
          <li>
            Final unwatermarked files and agreed deliverables
            are released after the outstanding balance is paid.
          </li>
          <li>
            Rescheduling and cancellation arrangements are
            discussed and agreed before booking.
          </li>
        </ul>
      </section>

      {/* Client Feedback */}
      <section
        className="feedback-section"
        style={{
          maxWidth: "800px",
          margin: "60px auto 30px",
          padding: "40px 20px",
          textAlign: "center",
          background: "#101014",
          borderRadius: "16px",
          border: "1px solid #29202e"
        }}
      >
        <h2>Client Feedback</h2>

        <p style={{ color: "#bbb", lineHeight: "1.8" }}>
          Have we worked together? Share your experience.
          Your feedback helps us grow and serve artists better.
        </p>

        <a
          href={feedbackUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "inline-block",
            marginTop: "20px",
            padding: "14px 30px",
            background: "#ff00a8",
            color: "#fff",
            textDecoration: "none",
            borderRadius: "30px",
            fontWeight: "600",
            transition: "0.3s"
          }}
        >
          Leave Client Feedback
        </a>

        <p style={{ fontSize: "13px", color: "#888", marginTop: "20px" }}>
          Your feedback is valuable to us. Thank you for your support.
        </p>
      </section>
    </div>
  );
};

export default Contact;
