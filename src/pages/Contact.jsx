
const Contact = () => {
  const feedbackUrl =
    "https://script.google.com/macros/s/AKfycbxWXSSqV8kc7_UoY4fnyLKa2FR3Pij-RbBmsNjXhCajHGJck69oUPrFEXJsGgVx3EJN/exec";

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
        <a href="https://www.youtube.com/@yungmora_420"
          target="_blank" rel="noopener noreferrer">YouTube</a>
        {" | "}
        <a href="https://x.com/morazbeatz"
          target="_blank" rel="noopener noreferrer">Twitter</a>
        {" | "}
        <a href="https://www.facebook.com/moraondbeat"
          target="_blank" rel="noopener noreferrer">Facebook</a>
      </div>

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
