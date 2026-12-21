
import { useLocation } from "react-router-dom";
import { useState } from "react";
import { supabase } from "../lib/supabase";

const Contact = () => {
  const location = useLocation();

  const feedbackUrl =
    "https://script.google.com/macros/s/AKfycbxWXSSqV8kc7_UoY4fnyLKa2FR3Pij-RbBmsNjXhCajHGJck69oUPrFEXJsGgVx3EJN/exec";

  const whatsappNumber = "2349052297452";
  const selectedService = location.state?.service || "";

  const [enquiryMessage, setEnquiryMessage] = useState("");
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [submittingEnquiry, setSubmittingEnquiry] = useState(false);
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [whatsappLink, setWhatsappLink] = useState("");

  async function handleEnquiry(event) {
    event.preventDefault();

    const form = event.currentTarget;

    const name = form.elements.name.value.trim();
    const email = form.elements.email.value.trim();
    const service = form.elements.service.value;
    const bookingLocation = form.elements.bookingLocation.value;
    const project = form.elements.project.value.trim();
    const budget = form.elements.budget.value.trim();
    const timeline = form.elements.timeline.value.trim();

    const message = `Hello Yung Mora, I'm interested in your services.

Name: ${name}
Email: ${email || "Not provided"}
Service: ${service}
Booking Preference: ${bookingLocation}
Project Details: ${project}
Budget: ${budget || "Open to discussion"}
Timeline: ${timeline || "Flexible"}

I'd like to receive a quotation based on my project requirements. Please let me know the available options and payment arrangements.

Thank you.`;

    const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;

    setSubmittingEnquiry(true);
    setEnquiryMessage("");
    setWhatsappLink("");

    // Open a tab immediately to avoid browser popup blocking.
    const whatsappWindow = window.open("about:blank", "_blank");

    if (whatsappWindow) {
      whatsappWindow.opener = null;
    }

    try {
      const { error } = await supabase
        .from("enquiries")
        .insert({
          sender_name: name,
          sender_email: email || null,
          subject: `${service} enquiry`,
          message,
          service_interest: service,
          status: "new"
        });

      if (error) throw error;

      setEnquiryMessage(
        "Your enquiry has been saved successfully. You can now send it through WhatsApp."
      );

      if (whatsappWindow && !whatsappWindow.closed) {
        whatsappWindow.location.href = whatsappUrl;
      } else {
        setWhatsappLink(whatsappUrl);
      }

      form.reset();
    } catch (error) {
      if (whatsappWindow && !whatsappWindow.closed) {
        whatsappWindow.close();
      }

      setEnquiryMessage(
        error.message || "Unable to submit your enquiry. Please try again."
      );
    } finally {
      setSubmittingEnquiry(false);
    }
  }

  async function handleFeedback(event) {
    event.preventDefault();

    const form = event.currentTarget;

    const clientName = form.elements.clientName.value.trim();
    const feedback = form.elements.feedback.value.trim();
    const ratingValue = form.elements.rating.value;

    setSubmittingFeedback(true);
    setFeedbackMessage("");

    try {
      const { error } = await supabase
        .from("client_feedback")
        .insert({
          client_name: clientName,
          feedback,
          rating: ratingValue ? Number(ratingValue) : null,
          status: "draft",
          is_featured: false
        });

      if (error) throw error;

      setFeedbackMessage(
        "Thank you! Your feedback has been submitted and is awaiting review."
      );

      form.reset();
    } catch (error) {
      setFeedbackMessage(
        error.message || "Unable to submit your feedback. Please try again."
      );
    } finally {
      setSubmittingFeedback(false);
    }
  }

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

          <input
            type="email"
            name="email"
            placeholder="Your Email Address (Optional)"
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

          <button type="submit" disabled={submittingEnquiry}>
            {submittingEnquiry
              ? "Submitting Enquiry..."
              : "Request a Quotation on WhatsApp"}
          </button>
        </form>

        {enquiryMessage && (
          <p role="status" aria-live="polite">
            {enquiryMessage}
          </p>
        )}

        {whatsappLink && (
          <p>
            <a href={whatsappLink} target="_blank" rel="noopener noreferrer">
              Continue to WhatsApp and send your enquiry
            </a>
          </p>
        )}

        <p>
          Your enquiry is saved in our system before WhatsApp opens.
          No booking is confirmed until the project details, quotation
          and payment arrangements are agreed.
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

        <form onSubmit={handleFeedback} className="client-enquiry-form">
          <input
            type="text"
            name="clientName"
            placeholder="Your Name or Artist Name"
            required
          />

          <select name="rating" defaultValue="">
            <option value="">Select a Rating (Optional)</option>
            <option value="5">5 - Excellent</option>
            <option value="4">4 - Very Good</option>
            <option value="3">3 - Good</option>
            <option value="2">2 - Fair</option>
            <option value="1">1 - Poor</option>
          </select>

          <textarea
            name="feedback"
            placeholder="Tell us about your experience working with Yung Mora..."
            rows="5"
            required
          />

          <button type="submit" disabled={submittingFeedback}>
            {submittingFeedback
              ? "Submitting Feedback..."
              : "Submit Client Feedback"}
          </button>
        </form>

        {feedbackMessage && (
          <p role="status" aria-live="polite">
            {feedbackMessage}
          </p>
        )}

        <p style={{ color: "#aaa", marginTop: "20px" }}>
          Feedback is reviewed before publication. Your submission
          will not appear publicly until approved.
        </p>

        <p style={{ marginTop: "20px" }}>
          Prefer the existing feedback form?
          {" "}
          <a
            href={feedbackUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Use the alternative feedback form
          </a>
        </p>
      </section>
    </div>
  );
};

export default Contact;
