import { useState } from "react";
import artwork from "../assets/afrobeat-cover.jpg";
import beat from "../assets/vibe-mosaic.mp3";

const silentSpeechTracks = [
  { title: "Action Speaking", file: "Action Speaking.mp3" },
  { title: "Feeling Fly", file: "Feeling Fly.mp3" },
  { title: "Possessed", file: "Possessed.mp3" },
  { title: "Slow Rhythm", file: "Slow Rhythm.mp3" },
  { title: "Unbreakable", file: "Unbreakable.mp3" },
];

const publicAsset = (path) =>
  `${import.meta.env.BASE_URL}${path
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/")}`;

const Music = () => {
  const [activeProject, setActiveProject] = useState(null);
  const [selectedTrack, setSelectedTrack] = useState(
    silentSpeechTracks[0]
  );

  const selectProject = (project) => {
    setActiveProject((current) =>
      current === project ? null : project
    );
  };

  // Discourage casual downloading/copying through the audio player's UI.
  // This cannot prevent recording or capturing audio from a browser.
  const protectPreview = (event) => {
    event.preventDefault();
  };

  return (
    <main className="music-page">

      {/* HERO */}
      <section className="music-hero">
        <span className="music-eyebrow">
          YUNG MORA • MUSIC & PRODUCTION
        </span>
        <h1>Sound That Moves You.</h1>
        <p>
          Explore original beats, discover new sounds and experience
          the music of Yung Mora.
        </p>

        <div className="music-hero-buttons">
          <button
            className="btn primary"
            onClick={() =>
              document.getElementById("beats")?.scrollIntoView({
                behavior: "smooth",
              })
            }
          >
            Explore Beats
          </button>

          <button
            className="btn secondary"
            onClick={() =>
              document.getElementById("spotify")?.scrollIntoView({
                behavior: "smooth",
              })
            }
          >
            Listen on Spotify
          </button>
        </div>
      </section>

      {/* FEATURED PROJECT */}
      <section className="music-feature">
        <div className="music-feature-image">
          <img
            src="/Yungmora-Website/images/hero.png"
            alt="Yung Mora PACE SETTER album artwork"
          />
        </div>

        <div className="music-feature-info">
          <span className="music-eyebrow">CURRENT PROJECT</span>
          <h2>PACE SETTER</h2>
          <p className="music-feature-subtitle">
            The Album • Coming Soon
          </p>
          <p>
            A new musical chapter from Yung Mora. Follow the journey
            as PACE SETTER takes shape.
          </p>

          <button
            className="btn primary"
            onClick={() =>
              document.getElementById("spotify")?.scrollIntoView({
                behavior: "smooth",
              })
            }
          >
            Explore My Music
          </button>
        </div>
      </section>

      {/* SPOTIFY */}
      <section className="music-section" id="spotify">
        <div className="music-section-heading">
          <span className="music-eyebrow">STREAM MY MUSIC</span>
          <h2>Find Me on Spotify</h2>
          <p>Explore my artist profile and discover my releases.</p>
        </div>

        <div className="embed-container">
          <iframe
            title="Yung Mora Spotify Artist Profile"
            src="https://open.spotify.com/embed/artist/7MsTBCnYP2sz7rwhdXo5sL"
            width="100%"
            height="380"
            frameBorder="0"
            allow="encrypted-media"
            loading="lazy"
          />
        </div>
      </section>

      {/* YOUTUBE */}
      <section className="music-section">
        <div className="music-section-heading">
          <span className="music-eyebrow">WATCH & LISTEN</span>
          <h2>Latest on YouTube</h2>
          <p>Watch music, beats and other sounds from the studio.</p>
        </div>

        <div className="embed-container">
          <iframe
            title="Yung Mora YouTube Video"
            width="100%"
            height="380"
            src="https://www.youtube.com/embed/9pVAaiBqr14"
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            loading="lazy"
          />
        </div>
      </section>

      {/* BEAT STORE */}
      <section className="music-section" id="beats">
        <div className="music-section-heading">
          <span className="music-eyebrow">ORIGINAL INSTRUMENTALS</span>
          <h2>Explore My Beats</h2>
          <p>
            Choose a project to explore and listen to its sound.
          </p>
        </div>

        <div className="beats-grid">

          {/* VIBE MOSAIC */}
          <article
            className={`beat-card ${
              activeProject === "vibe" ? "active-beat" : ""
            }`}
          >
            <img
              src={artwork}
              alt="Vibe Mosaic instrumental artwork"
            />

            <div className="beat-info">
              <span className="beat-category">
                AFROBEAT • INSTRUMENTAL
              </span>

              <h3>Vibe Mosaic</h3>
              <p>An original instrumental for your next project.</p>

              <button
                className="btn primary"
                onClick={() => selectProject("vibe")}
              >
                {activeProject === "vibe"
                  ? "Close Project"
                  : "Explore Vibe Mosaic"}
              </button>

              {activeProject === "vibe" && (
                <div className="beat-player">
                  <p>Listen to the preview. Preview playback only; licensing required for use.</p>

                  <audio
                    controls
                    preload="none"
                    controlsList="nodownload"
                    onContextMenu={protectPreview}
                    key="vibe-mosaic"
                  >
                    <source src={beat} type="audio/mpeg" />
                    Your browser does not support audio playback.
                  </audio>

                  <a
                    className="btn primary beat-buy"
                    href="https://wa.me/2349052297452?text=I%20want%20to%20buy%20Vibe%20Mosaic%20beat"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Buy This Beat — ₦15,000
                  </a>
                </div>
              )}
            </div>
          </article>

          {/* SILENT SPEECH */}
          <article
            className={`beat-card ${
              activeProject === "silent" ? "active-beat" : ""
            }`}
          >
            <img
              src={publicAsset("images/silent-speech.png")}
              alt="SILENT SPEECH instrumental project artwork"
            />

            <div className="beat-info">
              <span className="beat-category">
                INSTRUMENTAL COLLECTION • 5 TRACKS
              </span>

              <h3>SILENT SPEECH</h3>
              <p>
                5 tracks. 5 moods. 0 words.
              </p>

              <button
                className="btn primary"
                onClick={() => selectProject("silent")}
              >
                {activeProject === "silent"
                  ? "Close Project"
                  : "Explore SILENT SPEECH"}
              </button>

              {activeProject === "silent" && (
                <div className="beat-player">
                  <label htmlFor="silent-track">
                    Select an instrumental
                  </label>

                  <select
                    id="silent-track"
                    value={selectedTrack.file}
                    onChange={(event) => {
                      const track = silentSpeechTracks.find(
                        (item) => item.file === event.target.value
                      );
                      if (track) setSelectedTrack(track);
                    }}
                  >
                    {silentSpeechTracks.map((track) => (
                      <option key={track.file} value={track.file}>
                        {track.title}
                      </option>
                    ))}
                  </select>

                  <h4>{selectedTrack.title}</h4>

                  <p>Preview playback only; licensing required for use.</p>

                  <audio
                    controls
                    preload="none"
                    controlsList="nodownload"
                    onContextMenu={protectPreview}
                    key={selectedTrack.file}
                  >
                    <source
                      src={publicAsset(
                        `Sound/Silent Speech/${selectedTrack.file}`
                      )}
                      type="audio/mpeg"
                    />
                    Your browser does not support audio playback.
                  </audio>
                </div>
              )}
            </div>
          </article>

        </div>

        {/* COPYRIGHT & LICENSING NOTICE */}
        <aside className="beat-copyright-notice">
          <h3>Music Usage & Copyright Notice</h3>
          <p>
            All beats, instrumentals, compositions and recordings displayed
            here are the intellectual property of Yung Mora, unless otherwise
            stated. These audio previews are provided for listening and
            evaluation only.
          </p>
          <p>
            Listening to or streaming a preview does not grant a beat licence
            or transfer ownership. You may not download, copy, redistribute,
            resell, upload elsewhere, release, sample, modify or use these
            instrumentals in commercial or public projects without an
            appropriate licence or prior written permission.
          </p>
          <p>
            For licensing, release permissions or other authorized use,
            contact Yung Mora directly through the official website contact
            page or the purchase enquiry link.
          </p>
          <p className="beat-copyright-footer">
            © Yung Mora. All rights reserved. Unauthorized use or distribution
            is prohibited.
          </p>
        </aside>
      </section>

      {/* PRODUCTION CTA */}
      <section className="music-cta">
        <span className="music-eyebrow">LET'S CREATE SOMETHING</span>
        <h2>Have a Sound in Mind?</h2>
        <p>
          Need an original beat, recording session, mixing or
          mastering? Let's discuss your next project.
        </p>

        <a
          href="/Yungmora-Website/#/contact"
          className="btn primary"
        >
          Discuss Your Project
        </a>
      </section>

    </main>
  );
};

export default Music;
