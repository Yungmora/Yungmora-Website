
import { Link } from "react-router-dom";
import { useState } from "react";

const genres = ["Afrobeat", "Amapiano", "AfroSwing", "UK Drill", "Trap"];

const Home = () => {
  const [preferences, setPreferences] = useState([]);
  const [otherGenre, setOtherGenre] = useState("");

  const handleGenreChange = (genre) => {
    setPreferences((current) =>
      current.includes(genre)
        ? current.filter((item) => item !== genre)
        : [...current, genre]
    );
  };

  const handleSubmit = () => {
    const selected = [
      ...preferences,
      ...(otherGenre.trim() ? [otherGenre.trim()] : [])
    ];

    if (selected.length === 0) {
      alert("Please select at least one genre.");
      return;
    }

    alert("Your selected genres: " + selected.join(", "));
  };

  return (
    <main className="home-page">

      {/* Hero */}
      <section className="hero">
        <span className="hero-label">MUSIC • CREATIVITY • SOUND</span>

        <h1>Welcome to Yung Mora's World of Sound</h1>

        <p>
          Where sound meets identity. Discover original beats,
          explore music projects and experience professional
          music production, recording and sound engineering.
        </p>

        <div className="hero-buttons">
          <Link to="/music" className="btn primary">
            Explore My Music
          </Link>

          <Link to="/contact" className="btn secondary">
            Work With Me
          </Link>
        </div>
      </section>

      {/* Current Project */}
      <section className="home-section current-project">
        <div className="section-heading">
          <span className="section-label">CURRENTLY IN PROGRESS</span>
          <h2>The Next Chapter: PACE SETTER</h2>
          <p>
            An upcoming album project built around different sounds,
            moods and musical experiences.
          </p>
        </div>

        <div className="project-card">
          <div className="project-artwork">
            <img
              src="/Yungmora-Website/images/hero.png"
              alt="Yung Mora music project artwork"
            />
          </div>

          <div className="project-details">
            <span className="project-status">ALBUM IN DEVELOPMENT</span>
            <h3>PACE SETTER</h3>
            <p>
              Seven tracks mastered as of December 12, 2026,
              with more creative work ahead.
            </p>
            <Link to="/music" className="btn primary">
              Explore Music
            </Link>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="home-section services-section">
        <div className="section-heading">
          <span className="section-label">WHAT I DO</span>
          <h2>Sound Is My Craft</h2>
          <p>From the first idea to the final master.</p>
        </div>

        <div className="services-grid">
          <article className="service-card">
            <span className="service-number">01</span>
            <h3>Music Production</h3>
            <p>
              Original instrumentals and sound creation
              tailored to your artistic direction.
            </p>
          </article>

          <article className="service-card">
            <span className="service-number">02</span>
            <h3>Recording</h3>
            <p>
              Recording sessions designed to capture
              your best performance.
            </p>
          </article>

          <article className="service-card">
            <span className="service-number">03</span>
            <h3>Mixing & Mastering</h3>
            <p>
              Audio finishing focused on clarity,
              balance and professional sound.
            </p>
          </article>
        </div>

        <div className="services-cta">
          <Link to="/contact" className="btn secondary">
            Discuss Your Project
          </Link>
        </div>
      </section>

      {/* Genre Preferences */}
      <section className="home-section genres">
        <div className="section-heading">
          <span className="section-label">YOUR SOUND, YOUR CHOICE</span>
          <h2>Select Your Top Genres</h2>
          <p>
            What kind of music do you enjoy most?
            Select as many genres as you like.
          </p>
        </div>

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
          <label htmlFor="otherGenre">Other genre</label>
          <input
            id="otherGenre"
            type="text"
            value={otherGenre}
            onChange={(e) => setOtherGenre(e.target.value)}
            placeholder="Tell us another genre..."
          />
        </div>

        <button className="btn primary" onClick={handleSubmit}>
          Submit Preferences
        </button>
      </section>

      {/* Final Call to Action */}
      <section className="home-cta">
        <h2>Let's Create Something That Lasts.</h2>
        <p>
          Have a project in mind? Let's turn your musical ideas
          into something worth listening to.
        </p>
        <Link to="/contact" className="btn primary">
          Get In Touch
        </Link>
      </section>

    </main>
  );
};

export default Home;
