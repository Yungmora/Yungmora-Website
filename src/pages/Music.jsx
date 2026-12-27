
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { getFileUrl } from "../lib/storage";
import { recordAnalyticsEvent } from "../lib/analytics";
import {
  accumulatePlaybackTime,
  clearPlaybackPosition,
  resetPlaybackProgress,
  startPlaybackSegment,
} from "../lib/music-playback";

const publicAsset = (path) =>
  `${import.meta.env.BASE_URL}${path
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/")}`;

const formatReleaseType = (value) => {
  if (!value) return "MUSIC RELEASE";
  return value.replace(/[-_]/g, " ").toUpperCase();
};

const formatPrice = (price, currency) => {
  if (price == null || price === "") return null;

  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: currency || "NGN",
      maximumFractionDigits: 2,
    }).format(Number(price));
  } catch {
    return `${currency || "NGN"} ${price}`;
  }
};

const Music = () => {
  const [releases, setReleases] = useState([]);
  const [loadingReleases, setLoadingReleases] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [activeReleaseId, setActiveReleaseId] = useState(null);
  const [selectedTracks, setSelectedTracks] = useState({});

  useEffect(() => {
    let cancelled = false;

    const loadPublishedMusic = async () => {
      setLoadingReleases(true);
      setLoadError("");

      try {
        const { data: releaseData, error: releaseError } = await supabase
          .from("music_releases")
          .select(
            "id, title, release_type, description, cover_image, release_date, purchase_price, currency"
          )
          .eq("status", "published")
          .order("created_at", { ascending: false });

        if (releaseError) throw releaseError;

        const publishedReleases = releaseData || [];

        if (publishedReleases.length === 0) {
          if (!cancelled) setReleases([]);
          return;
        }

        const releaseIds = publishedReleases.map((release) => release.id);

        const { data: trackData, error: trackError } = await supabase
          .from("music_tracks")
          .select(
            "id, release_id, title, track_number, audio_file, is_instrumental, duration_seconds"
          )
          .in("release_id", releaseIds)
          .eq("status", "published")
          .order("track_number", { ascending: true });

        if (trackError) throw trackError;

        const tracksWithUrls = await Promise.all(
          (trackData || []).map(async (track) => {
            if (!track.audio_file) return { ...track, audioUrl: null };

            try {
              const audioUrl = await getFileUrl(
                "music-audio",
                track.audio_file
              );

              return { ...track, audioUrl };
            } catch (error) {
              console.error(
                `Unable to load audio for ${track.title}:`,
                error
              );

              return { ...track, audioUrl: null };
            }
          })
        );

        const releasesWithAssets = await Promise.all(
          publishedReleases.map(async (release) => {
            let artworkUrl = null;

            if (release.cover_image) {
              try {
                artworkUrl = await getFileUrl(
                  "music-artwork",
                  release.cover_image
                );
              } catch (error) {
                console.error(
                  `Unable to load artwork for ${release.title}:`,
                  error
                );
              }
            }

            return {
              ...release,
              artworkUrl,
              tracks: tracksWithUrls.filter(
                (track) => track.release_id === release.id
              ),
            };
          })
        );

        if (!cancelled) setReleases(releasesWithAssets);
      } catch (error) {
        console.error("Unable to load published music:", error);

        if (!cancelled) {
          setLoadError(
            "Music is temporarily unavailable. Please try again shortly."
          );

          setReleases([]);
        }
      } finally {
        if (!cancelled) setLoadingReleases(false);
      }
    };

    loadPublishedMusic();

    return () => {
      cancelled = true;
    };
  }, []);

  const selectProject = (releaseId) => {
    setActiveReleaseId((current) =>
      current === releaseId ? null : releaseId
    );
  };

  const handleTrackChange = (releaseId, trackId, tracks) => {
    const track = tracks.find((item) => item.id === trackId);

    if (!track) return;

    setSelectedTracks((current) => ({
      ...current,
      [releaseId]: track,
    }));
  };

  // Discourage casual downloading/copying through the audio player's UI.
  // This cannot prevent recording or capturing audio from a browser.
  const protectPreview = (event) => {
    event.preventDefault();
  };

  // Record one play when a preview reaches 30 seconds.
  const handleAudioTimeUpdate = (event, track) => {
    const audio = event.currentTarget;

    if (accumulatePlaybackTime(audio, audio.currentTime)) {
      recordAnalyticsEvent({
        event_type: "music_play",
        page_path: "/music",
        content_id: track.id,
        content_title: track.title,
      });
    }
  };

  const handleAudioPlay = (event) => {
    startPlaybackSegment(event.currentTarget);
  };

  const handleAudioPause = (event) => {
    clearPlaybackPosition(event.currentTarget);
  };

  const handleAudioSeeking = (event) => {
    clearPlaybackPosition(event.currentTarget);
  };

  const handleAudioSeeked = (event) => {
    const audio = event.currentTarget;

    if (!audio.paused) startPlaybackSegment(audio);
  };

  // Allow another play to count after the preview finishes.
  const handleAudioEnded = (event) => {
    resetPlaybackProgress(event.currentTarget);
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
            src={publicAsset("images/hero.png")}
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

          <p>
            Explore my artist profile and discover my releases.
          </p>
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

          <p>
            Watch music, beats and other sounds from the studio.
          </p>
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

      {/* CMS-POWERED RELEASES */}
      <section className="music-section" id="beats">
        <div className="music-section-heading">
          <span className="music-eyebrow">
            ORIGINAL INSTRUMENTALS
          </span>

          <h2>Explore My Music</h2>

          <p>
            Choose a project to explore and listen to its published tracks.
          </p>
        </div>

        {loadingReleases && (
          <p role="status">Loading music releases...</p>
        )}

        {!loadingReleases && loadError && (
          <p role="alert">{loadError}</p>
        )}

        {!loadingReleases && !loadError && releases.length === 0 && (
          <p>
            New instrumentals and music projects will appear here when
            they are ready for release. Check back soon.
          </p>
        )}

        {!loadingReleases && !loadError && releases.length > 0 && (
          <div className="beats-grid">
            {releases.map((release) => {
              const isActive = activeReleaseId === release.id;
              const tracks = release.tracks || [];

              const selectedTrack =
                tracks.find(
                  (track) =>
                    track.id === selectedTracks[release.id]?.id
                ) || tracks[0] || null;

              const price = formatPrice(
                release.purchase_price,
                release.currency
              );

              return (
                <article
                  className={`beat-card ${
                    isActive ? "active-beat" : ""
                  }`}
                  key={release.id}
                >
                  <img
                    src={
                      release.artworkUrl ||
                      publicAsset("images/hero.png")
                    }
                    alt={`${release.title} artwork`}
                  />

                  <div className="beat-info">
                    <span className="beat-category">
                      {formatReleaseType(release.release_type)}
                      {tracks.length > 0
                        ? ` • ${tracks.length} TRACK${
                            tracks.length === 1 ? "" : "S"
                          }`
                        : ""}
                    </span>

                    <h3>{release.title}</h3>

                    {release.description && (
                      <p>{release.description}</p>
                    )}

                    {price && <p>Listed price: {price}</p>}

                    <button
                      className="btn primary"
                      onClick={() => selectProject(release.id)}
                    >
                      {isActive
                        ? "Close Project"
                        : `Explore ${release.title}`}
                    </button>

                    {isActive && (
                      <div className="beat-player">
                        {tracks.length === 0 ? (
                          <p>
                            Tracks for this release are coming soon.
                          </p>
                        ) : (
                          <>
                            <label htmlFor={`track-${release.id}`}>
                              Select a track
                            </label>

                            <select
                              id={`track-${release.id}`}
                              value={selectedTrack?.id || ""}
                              onChange={(event) =>
                                handleTrackChange(
                                  release.id,
                                  event.target.value,
                                  tracks
                                )
                              }
                            >
                              {tracks.map((track) => (
                                <option
                                  key={track.id}
                                  value={track.id}
                                >
                                  {track.track_number}. {track.title}
                                </option>
                              ))}
                            </select>

                            {selectedTrack && (
                              <>
                                <h4>{selectedTrack.title}</h4>

                                <p>
                                  Preview playback only; licensing
                                  required for use.
                                </p>

                                {selectedTrack.audioUrl ? (
                                  <audio
                                    controls
                                    preload="none"
                                    controlsList="nodownload"
                                    onContextMenu={protectPreview}
                                    key={selectedTrack.id}
                                    onPlay={handleAudioPlay}
                                    onPause={handleAudioPause}
                                    onSeeking={handleAudioSeeking}
                                    onSeeked={handleAudioSeeked}
                                    onTimeUpdate={(event) =>
                                      handleAudioTimeUpdate(
                                        event,
                                        selectedTrack
                                      )
                                    }
                                    onEnded={handleAudioEnded}
                                  >
                                    <source
                                      src={selectedTrack.audioUrl}
                                      type="audio/mpeg"
                                    />

                                    Your browser does not support audio
                                    playback.
                                  </audio>
                                ) : (
                                  <p>
                                    Audio preview is currently unavailable.
                                  </p>
                                )}
                              </>
                            )}
                          </>
                        )}

                        <Link
                          to="/contact"
                          className="btn primary beat-buy"
                        >
                          Enquire About Licensing
                        </Link>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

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
            page.
          </p>

          <p className="beat-copyright-footer">
            © Yung Mora. All rights reserved. Unauthorized use or
            distribution is prohibited.
          </p>
        </aside>
      </section>

      {/* PRODUCTION CTA */}
      <section className="music-cta">
        <span className="music-eyebrow">
          LET'S CREATE SOMETHING
        </span>

        <h2>Have a Sound in Mind?</h2>

        <p>
          Need an original beat, recording session, mixing or
          mastering? Let's discuss your next project.
        </p>

        <Link to="/contact" className="btn primary">
          Discuss Your Project
        </Link>
      </section>
    </main>
  );
};

export default Music;
