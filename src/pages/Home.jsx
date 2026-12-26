
import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase";

const publicAsset = (path) =>
  `${import.meta.env.BASE_URL}${path
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/")}`;

const genres = [
  "Afrobeat",
  "Amapiano",
  "AfroSwing",
  "UK Drill",
  "Trap",
  "R&B",
  "Gospel",
  "Hip-Hop",
  "Reggae",
  "Soul"
];

const reasons = [
  "The rhythm and groove",
  "The lyrics and storytelling",
  "The mood and vibe",
  "The energy and dance feeling",
  "The culture and identity",
  "It helps me relax",
  "The sound and production"
];

const genreSubmissionUrl =
  "https://script.google.com/macros/s/AKfycbxWXSSqV8kc7_UoY4fnyLKa2FR3Pij-RbBmsNjXhCajHGJck69oUPrFEXJsGgVx3EJN/exec";

const formatServicePrice = (service) => {
  if (service.starting_price === null || service.starting_price === undefined) {
    return "Custom Quote";
  }

  const currency = service.currency || "NGN";
  const formatted = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 0
  }).format(Number(service.starting_price));

  return `From ${formatted}`;
};

const getEnquiryServiceValue = (title = "") => {
  const normalized = title.toLowerCase();

  if (normalized.includes("music production") || normalized.includes("beat")) {
    return "Beat Production";
  }

  if (
    normalized.includes("recording") &&
    normalized.includes("mixing") &&
    normalized.includes("mastering")
  ) {
    return "Recording, Mixing and Mastering";
  }

  if (normalized.includes("recording")) {
    return "Recording Session";
  }

  if (normalized.includes("mixing") && normalized.includes("mastering")) {
    return "Mixing and Mastering";
  }

  if (normalized.includes("mixing")) return "Mixing";
  if (normalized.includes("mastering")) return "Mastering";

  return title;
};

const Home = () => {
  const [preferences, setPreferences] = useState([]);
  const [otherGenre, setOtherGenre] = useState("");
  const [selectedReasons, setSelectedReasons] = useState([]);
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState("");
  const [statusType, setStatusType] = useState("");
  const [pollResults, setPollResults] = useState(null);
  const [resultsLoading, setResultsLoading] = useState(true);
  const [homepageContent, setHomepageContent] = useState({});
  const [publishedServices, setPublishedServices] = useState([]);

  const loadHomepageContent = async () => {
    try {
      const [homepageResult, servicesResult] = await Promise.all([
        supabase
          .from("homepage_content")
          .select("section_key, content")
          .eq("status", "published"),

        supabase
          .from("services")
          .select("id, title, description, starting_price, currency, pricing_note, service_features, display_order")
          .eq("status", "published")
          .order("display_order", { ascending: true })
      ]);

      const sections = {};
      if (homepageResult.error) {
        console.error(
          "Homepage sections could not be loaded:",
          homepageResult.error
        );
      } else {
        (homepageResult.data || []).forEach((record) => {
          sections[record.section_key] = record.content || {};
        });
      }

      if (servicesResult.error) {
        console.error(
          "Published services could not be loaded:",
          servicesResult.error
        );
      }

      return {
        sections,
        services: servicesResult.error ? [] : servicesResult.data || []
      };
    } catch (error) {
      console.error("Homepage CMS content could not be loaded:", error);
      return { sections: {}, services: [] };
    }
  };

  const handleGenreChange = (genre) => {
    setPreferences((current) =>
      current.includes(genre)
        ? current.filter((item) => item !== genre)
        : [...current, genre]
    );
  };

  const handleReasonChange = (reason) => {
    setSelectedReasons((current) =>
      current.includes(reason)
        ? current.filter((item) => item !== reason)
        : [...current, reason]
    );
  };

  const loadPollResults = () => {
    const callbackName =
      "yungMoraPollResults_" + Date.now();

    const script = document.createElement("script");

    window[callbackName] = (data) => {
      setPollResults(data);
      setResultsLoading(false);
      delete window[callbackName];
      script.remove();
    };

    script.src =
      `${genreSubmissionUrl}?action=pollResults&callback=${callbackName}`;

    script.onerror = () => {
      setResultsLoading(false);
      delete window[callbackName];
      script.remove();
    };

    document.body.appendChild(script);
  };

  const refreshPollResults = () => {
    setResultsLoading(true);
    loadPollResults();
  };

  useEffect(() => {
    loadPollResults();
    let active = true;

    loadHomepageContent().then(({ sections, services }) => {
      if (!active) return;
      setHomepageContent(sections);
      setPublishedServices(services);
    });

    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async () => {
    const selected = [
      ...preferences,
      ...(otherGenre.trim() ? [otherGenre.trim()] : [])
    ];

    const uniqueGenres = [
      ...new Set(selected.map((genre) => genre.trim()).filter(Boolean))
    ];

    if (uniqueGenres.length === 0) {
      setStatus("Choose at least one genre before voting.");
      setStatusType("error");
      return;
    }

    setIsSubmitting(true);
    setStatus("Sending your vote...");
    setStatusType("info");

    try {
      await fetch(genreSubmissionUrl, {
        method: "POST",
        mode: "no-cors",
        headers: {
          "Content-Type": "text/plain;charset=utf-8"
        },
        body: JSON.stringify({
          type: "genrePoll",
          genres: uniqueGenres,
          reasons: selectedReasons,
          comment: comment.trim()
        })
      });

      setStatus(
        "Your vote has been sent! Thanks for sharing your sound with the community."
      );
      setStatusType("success");

      setPreferences([]);
      setOtherGenre("");
      setSelectedReasons([]);
      setComment("");

      setTimeout(loadPollResults, 2000);

    } catch (error) {
      console.error("Poll submission error:", error);

      setStatus(
        "We couldn't send your vote. Please check your connection and try again."
      );
      setStatusType("error");

    } finally {
      setIsSubmitting(false);
    }
  };

  const hero = homepageContent.hero || {};
  const featuredAlbum = homepageContent.featured_album || {};
  const servicesIntro = homepageContent.services_intro || {};
  const bookingInfo = homepageContent.booking_info || {};
  const genrePoll = homepageContent.genre_poll || {};
  const finalCta = homepageContent.final_cta || {};

  return (
    <main className="home-page">

      {/* Hero */}
      <section className="hero">
        <span className="hero-label">{hero.label || "MUSIC • CREATIVITY • SOUND"}</span>

        <h1>{hero.heading || "Welcome to Yung Mora's World of Sound"}</h1>

        <p>
          {hero.description ||
            "Where sound meets identity. Discover original beats, explore music projects and experience professional music production, recording and sound engineering."}
        </p>

        <div className="hero-buttons">
          <Link to="/music" className="btn primary">
            {hero.primary_button || "Explore My Music"}
          </Link>

          <Link to="/contact" className="btn secondary">
            {hero.secondary_button || "Work With Me"}
          </Link>
        </div>
      </section>

      {/* Featured Album */}
      <section className="home-section current-project">
        <div className="section-heading">
          <span className="section-label">{featuredAlbum.section_label || "THE NEXT CHAPTER"}</span>
          <h2>{featuredAlbum.section_heading || "Introducing PACE SETTER"}</h2>
          <p>
            {featuredAlbum.section_description ||
              "A new musical chapter shaped by different sounds, moods and creative experiences."}
          </p>
        </div>

        <div className="project-card project-card-featured">
          <div className="project-artwork project-artwork-featured">
            <img
              src={publicAsset(featuredAlbum.artwork_path || "images/hero.png")}
              alt={`${featuredAlbum.album_title || "PACE SETTER"} — album by Yung Mora`}
            />
            <div className="project-artwork-overlay">
              <span>YUNG MORA</span>
              <strong>{featuredAlbum.album_title || "PACE SETTER"}</strong>
              <span>{featuredAlbum.album_status || "THE UPCOMING ALBUM"}</span>
            </div>
          </div>

          <div className="project-details project-details-featured">
            <span className="project-status">{featuredAlbum.album_status || "UPCOMING ALBUM"}</span>

            <h3>{featuredAlbum.album_title || "PACE SETTER"}</h3>

            <p>
              {featuredAlbum.album_description ||
                "Every sound has a story. Every mood has a rhythm. PACE SETTER brings together different musical directions and creative expressions in one project."}
            </p>

            <p>
              {featuredAlbum.album_story ||
                "This is the next chapter of my journey as a producer and artist. More than an album, it's a statement of sound, identity and creative evolution."}
            </p>

            <Link to="/music" className="btn primary">
              {featuredAlbum.button_text || "Explore My Music"}
            </Link>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="home-section services-section">
        <div className="section-heading">
          <span className="section-label">{servicesIntro.section_label || "PROFESSIONAL SERVICES"}</span>
          <h2>{servicesIntro.heading || "Bring Your Sound to Life"}</h2>
          <p>
            {servicesIntro.description ||
              "Whether you're starting with an idea, recording a song, or preparing a finished track for release, let's get your sound where it needs to be."}
          </p>
        </div>

        <div className="services-grid">
          {publishedServices.length > 0 ? (
            publishedServices.map((service, index) => (
              <article className="service-card" key={service.id}>
                <span className="service-number">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <h3>{service.title}</h3>
                <p>{service.description}</p>

                {Array.isArray(service.service_features) &&
                  service.service_features.length > 0 && (
                    <ul>
                      {service.service_features.map((feature, featureIndex) => (
                        <li key={`${service.title}-${featureIndex}`}>{feature}</li>
                      ))}
                    </ul>
                  )}

                <div className="service-price">
                  <strong>{formatServicePrice(service)}</strong>
                  <span>
                    {service.pricing_note ||
                      "Final quotation depends on your project requirements."}
                  </span>
                </div>

                <Link
                  to="/contact"
                  className="service-link"
                  state={{ service: getEnquiryServiceValue(service.title) }}
                >
                  Enquire About This Service →
                </Link>
              </article>
            ))
          ) : (
            <>


          <article className="service-card">
            <span className="service-number">01</span>
            <h3>Music Production</h3>
            <p>
              Original instrumentals, custom beats and sound
              production shaped around your style, identity
              and creative direction.
            </p>
            <ul>
              <li>Custom beat production</li>
              <li>Genre and sound development</li>
              <li>Instrumental creation</li>
            </ul>

            <div className="service-price">
              <strong>Custom Quote</strong>
              <span>Based on your production requirements.</span>
            </div>

            <Link
              to="/contact"
              className="service-link"
              state={{ service: "Beat Production" }}
            >
              Enquire About Production →
            </Link>
          </article>

          <article className="service-card">
            <span className="service-number">02</span>
            <h3>Full Recording Session</h3>
            <p>
              A focused recording environment to help artists
              capture performances, develop their songs and
              bring their ideas to life.
            </p>
            <ul>
              <li>Artist and vocal recording</li>
              <li>Recording session support</li>
              <li>Song development assistance</li>
            </ul>

            <div className="service-price">
              <strong>From ₦150,000</strong>
              <span>Negotiable. Final price depends on session requirements.</span>
            </div>

            <Link
              to="/contact"
              className="service-link"
              state={{ service: "Recording Session" }}
            >
              Book a Recording Session →
            </Link>
          </article>

          <article className="service-card">
            <span className="service-number">03</span>
            <h3>Recording, Mixing & Mastering</h3>
            <p>
              Complete audio production and finishing designed
              to capture, balance and prepare your music
              for release.
            </p>
            <ul>
              <li>Recording and vocal production</li>
              <li>Professional mixing and processing</li>
              <li>Final mastering for release</li>
            </ul>

            <div className="service-price">
              <strong>From ₦100,000 / Song</strong>
              <span>Negotiable. Final quotation depends on project scope.</span>
            </div>

            <Link
              to="/contact"
              className="service-link"
              state={{ service: "Recording, Mixing and Mastering" }}
            >
              Get Your Track Finished →
            </Link>
          </article>

                  </>
          )}
        </div>

        <div className="services-cta">
          <p>
            {servicesIntro.cta_description ||
              "Have a unique project or need more than one service? Let's discuss your vision and find the right approach."}
          </p>
          <Link to="/contact" className="btn primary">
            {servicesIntro.cta_button || "Start a Project Enquiry"}
          </Link>
        </div>

        {/* Flexible Booking and Pricing */}
        <div className="service-booking-info">
          <div className="section-heading">
            <span className="section-label">{bookingInfo.section_label || "FLEXIBLE BOOKING"}</span>
            <h2>{bookingInfo.heading || "Professional Services, Your Way"}</h2>
            <p>
              {bookingInfo.description ||
                "Every project is different. Final quotations are tailored to your requirements, location and budget."}
            </p>
          </div>

          <div className="services-grid">
            <article className="service-card">
              <h3>{bookingInfo.studio_title || "Studio Bookings"}</h3>
              <p>
                {bookingInfo.studio_description ||
                  "Visit the studio for recording and production sessions under an agreed booking arrangement."}
              </p>
            </article>

            <article className="service-card">
              <h3>{bookingInfo.location_title || "On-Location Services"}</h3>
              <p>
                {bookingInfo.location_description ||
                  "Services can be arranged at your preferred location. Transport, setup and other logistics may affect the final quotation."}
              </p>
            </article>

            <article className="service-card">
              <h3>{bookingInfo.remote_title || "Remote Collaboration"}</h3>
              <p>
                {bookingInfo.remote_description ||
                  "Work with me remotely on music production, recording support, mixing and mastering. Deliverables and collaboration requirements determine the final quote."}
              </p>
            </article>
          </div>

          <div className="service-pricing-note">
            <h3>{bookingInfo.pricing_title || "Flexible Pricing for Independent Artists"}</h3>
            <p>
              {bookingInfo.pricing_description ||
                "Working with a smaller budget? Let's discuss a practical arrangement. Depending on your requirements, we can adjust the project scope, session duration or deliverables to suit your budget without compromising professional standards."}
            </p>
            <p>
              {bookingInfo.additional_costs ||
                "Prices are starting references, not fixed quotations. Additional travel, equipment setup, accommodation and logistics costs may apply where necessary."}
            </p>
          </div>

          <div className="service-payment-note">
            <h3>{bookingInfo.payment_title || "Booking & Payment"}</h3>
            <p>
              {bookingInfo.payment_description ||
                "A 50% deposit confirms your booking. For larger projects, milestone payments may be arranged. The remaining balance is payable before final delivery of unwatermarked files."}
            </p>
            <p>
              {bookingInfo.payment_details ||
                "Project scope, included revisions, deliverables and payment arrangements are agreed before work begins. Simple projects may use a 50/50 payment arrangement."}
            </p>
          </div>

          <Link to="/contact" className="btn primary">
            {bookingInfo.button_text || "Discuss Your Project"}
          </Link>
        </div>
      </section>

      {/* Community Genre Poll */}
      <section className="home-section genres">
        <div className="section-heading">
          <span className="section-label">{genrePoll.section_label || "THE MUSIC COMMUNITY"}</span>
          <h2>{genrePoll.heading || "What's Your Sound?"}</h2>
          <p>
            {genrePoll.description ||
              "Music speaks differently to everybody. Vote for the genres you love and tell us what makes them special to you."}
          </p>
        </div>

        <h3>{genrePoll.genres_heading || "Your favorite genres"}</h3>

        <div className="genre-grid">
          {genres.map((genre) => (
            <label className="genre-option" key={genre}>
              <input
                type="checkbox"
                checked={preferences.includes(genre)}
                onChange={() => handleGenreChange(genre)}
              />
              <span>{genre}</span>
            </label>
          ))}
        </div>

        <div className="other-genre">
          <label htmlFor="otherGenre">Got another sound in mind?</label>
          <input
            id="otherGenre"
            type="text"
            value={otherGenre}
            onChange={(e) => setOtherGenre(e.target.value)}
            placeholder="Add your own genre..."
          />
        </div>

        <h3>{genrePoll.reasons_heading || "What makes you love your genre?"}</h3>
        <p>
          {genrePoll.reasons_description ||
            "Pick what connects with you. There are no wrong answers."}
        </p>

        <div className="genre-grid">
          {reasons.map((reason) => (
            <label className="genre-option" key={reason}>
              <input
                type="checkbox"
                checked={selectedReasons.includes(reason)}
                onChange={() => handleReasonChange(reason)}
              />
              <span>{reason}</span>
            </label>
          ))}
        </div>

        <div className="other-genre">
          <label htmlFor="genreComment">
            {genrePoll.comment_label || "Want to say more? (Optional)"}
          </label>
          <textarea
            id="genreComment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Tell us what your favorite music makes you feel..."
            rows={3}
            style={{
              width: "100%",
              padding: "13px",
              borderRadius: "8px",
              resize: "vertical"
            }}
          />
        </div>

        <button
          type="button"
          className="btn primary"
          onClick={handleSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting ? "Sending Your Vote..." : (genrePoll.vote_button || "Cast Your Vote")}
        </button>

        {status && (
          <p
            role="status"
            aria-live="polite"
            style={{
              marginTop: "18px",
              color:
                statusType === "success"
                  ? "#65d98a"
                  : statusType === "error"
                  ? "#ff7777"
                  : "#bbb",
              lineHeight: "1.6"
            }}
          >
            {status}
          </p>
        )}

        {/* Community Results - vertical column chart */}
        <div className="poll-results" style={{ marginTop: "50px" }}>
          <div className="section-heading">
            <span className="section-label">{genrePoll.results_label || "COMMUNITY VIBE CHECK"}</span>
            <h2>{genrePoll.results_heading || "What Everyone's Listening To"}</h2>
            <p>{genrePoll.results_description || "See which sounds are connecting with the community."}</p>
          </div>

          {resultsLoading && <p>Loading community results...</p>}

          {!resultsLoading && pollResults && (
            <>
              <p>Total poll submissions: {pollResults.totalVotes}</p>

              {(() => {
                const publicGenres = genres
                  .map((genre) => [genre, Number(pollResults.genres[genre] || 0)])
                  .filter(([, count]) => count > 0)
                  .sort((a, b) => b[1] - a[1]);

                const highestCount = Math.max(1, ...publicGenres.map(([, count]) => count));

                return publicGenres.length === 0 ? (
                  <p>Be the first to vote and set the vibe!</p>
                ) : (
                  <div
                    className="poll-vertical-chart"
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(64px, 1fr))",
                      gap: "9px",
                      alignItems: "stretch",
                      margin: "20px 0",
                      width: "100%",
                      maxWidth: "780px"
                    }}
                  >
                    {publicGenres.map(([genre, count]) => {
                      const percentage = pollResults.totalVotes
                        ? Math.round((count / pollResults.totalVotes) * 100)
                        : 0;
                      const barHeight = Math.max(8, Math.round((count / highestCount) * 115));

                      return (
                        <div
                          key={genre}
                          className="poll-vertical-item"
                          style={{
                            minWidth: 0,
                            textAlign: "center",
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "flex-end"
                          }}
                        >
                          <strong style={{ fontSize: "12px", marginBottom: "4px" }}>
                            {count} · {percentage}%
                          </strong>
                          <div
                            title={`${genre}: ${count} votes (${percentage}%)`}
                            style={{
                              height: "125px",
                              display: "flex",
                              alignItems: "flex-end",
                              justifyContent: "center",
                              background: "#29202e",
                              borderRadius: "10px 10px 4px 4px",
                              overflow: "hidden"
                            }}
                          >
                            <div
                              style={{
                                width: "62%",
                                height: `${barHeight}px`,
                                maxHeight: "100%",
                                background: "linear-gradient(180deg, #ff00aa, #b80078)",
                                borderRadius: "8px 8px 0 0",
                                transition: "height 0.5s ease"
                              }}
                            />
                          </div>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 600,
                              marginTop: "6px",
                              overflowWrap: "anywhere"
                            }}
                          >
                            {genre}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              <button
                type="button"
                className="btn secondary"
                onClick={refreshPollResults}
              >
                Refresh Community Results
              </button>
            </>
          )}

          {!resultsLoading && !pollResults && (
            <p>Community results are temporarily unavailable.</p>
          )}

          <p style={{ fontSize: "13px", color: "#888", marginTop: "20px" }}>
            This is an anonymous community poll. You can select more than one
            genre, so percentages may add up to more than 100%. Only preset
            genre totals are shown publicly; written comments are not displayed.
          </p>
        </div>
      </section>

      {/* Final Call to Action */}
      <section className="home-cta">
        <h2>{finalCta.heading || "Let's Create Something That Lasts."}</h2>
        <p>
          {finalCta.description ||
            "Have a project in mind? Let's turn your musical ideas into something worth listening to."}
        </p>
        <Link to="/contact" className="btn primary">
          {finalCta.button_text || "Get In Touch"}
        </Link>
      </section>

    </main>
  );
};

export default Home;
