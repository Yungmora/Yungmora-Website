
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { getFileUrl } from '../lib/storage'

const publicAsset = (path) =>
  `${import.meta.env.BASE_URL}${path
    .split('/')
    .map((part) => encodeURIComponent(part))
    .join('/')}`

const images = [
  {
    src: publicAsset('images/behind-the-scenes/first-home-studio.jpg'),
    legacyFile: 'first-home-studio.jpg',
    title: 'Where It Started',
    category: 'Studio Diaries',
    description:
      'My first home studio around 2016/2017. A modest beginning, but an important part of my journey as a music producer.'
  },
  {
    src: publicAsset('images/behind-the-scenes/mini-studio-setup.jpg'),
    legacyFile: 'mini-studio-setup.jpg',
    title: 'The Mini Studio Setup',
    category: 'Studio Diaries',
    description:
      'Another chapter in my studio journey. Every setup has a story, and every space has its own creative possibilities.'
  },
  {
    src: publicAsset('images/behind-the-scenes/kush-of-the-gods.jpg'),
    legacyFile: 'kush-of-the-gods.jpg',
    title: 'KODG – Kush of the Gods',
    category: 'Creative Work',
    description:
      'An instrumental project from my catalogue, capturing another phase of my creative exploration.'
  },
  {
    src: publicAsset('images/behind-the-scenes/bad-habit-original.jpg'),
    legacyFile: 'bad-habit-original.jpg',
    title: 'Bad Habit – Original',
    category: 'Creative Work',
    description:
      'The original artwork for Bad Habit, a project released in 2023.'
  },
  {
    src: publicAsset('images/behind-the-scenes/bad-habit-remastered.jpg'),
    legacyFile: 'bad-habit-remastered.jpg',
    title: 'Bad Habit – Remastered',
    category: 'Creative Work',
    description:
      'A renewed presentation of Bad Habit, revisiting an earlier chapter of my musical journey.'
  },
  {
    src: publicAsset('images/behind-the-scenes/spotify-milestone.jpg'),
    legacyFile: 'spotify-milestone.jpg',
    title: 'A Spotify Milestone',
    category: 'Milestones',
    description:
      'A moment worth documenting in my journey as an independent artist and producer.'
  }
]

const videos = [
  {
    src: publicAsset('videos/behind-the-scenes/amen-theme-performance-1.mp4'),
    legacyFile: 'amen-theme-performance-1.mp4',
    title: 'Badman Live – Amen Theme Concert',
    category: 'Live & Performance',
    description:
      'Performing Badman at the Amen Theme Concert by the Ability Boys.'
  },
  {
    src: publicAsset('videos/behind-the-scenes/amen-theme-performance-2.mp4'),
    legacyFile: 'amen-theme-performance-2.mp4',
    title: 'Badman Live – Performance Moments',
    category: 'Live & Performance',
    description:
      'More moments from my Badman performance at the Amen Theme Concert.'
  },
  {
    src: publicAsset('videos/behind-the-scenes/badman-snippet.mp4'),
    legacyFile: 'badman-snippet.mp4',
    title: 'Badman – PACE SETTER',
    category: 'Music & Projects',
    description:
      'A snippet of Badman, a song from my PACE SETTER album.'
  },
  {
    src: publicAsset('videos/behind-the-scenes/beat-session.mp4'),
    legacyFile: 'beat-session.mp4',
    title: 'Inside a Beat Session',
    category: 'Beat Making',
    description:
      'A glimpse into my beat-making workflow and the process of building a sound.'
  }
]

const BehindTheScenes = () => {
  const [cmsMedia, setCmsMedia] = useState([])

  useEffect(() => {
    const loadMedia = async () => {
      try {
        const { data, error } = await supabase
          .from('media_assets')
          .select('id, title, caption, media_type, file_path, category, display_order')
          .eq('status', 'published')
          .order('display_order', { ascending: true })

        if (error) throw error

        const mediaWithUrls = await Promise.all(
          (data || []).map(async (item) => {
            const signedUrl = await getFileUrl(
              'behind-the-scenes',
              item.file_path
            )

            return {
              ...item,
              src: signedUrl,
              description: item.caption || '',
              legacyFile: item.file_path.split('/').pop()
            }
          })
        )

        setCmsMedia(mediaWithUrls.filter((item) => item.src))
      } catch (error) {
        console.error('Unable to load published media:', error)
      }
    }

    loadMedia()
  }, [])

  const cmsImages = cmsMedia.filter(
    (item) => item.media_type === 'image'
  )

  const cmsVideos = cmsMedia.filter(
    (item) => item.media_type === 'video'
  )

  const migratedFiles = new Set(
    cmsMedia.map((item) => item.legacyFile)
  )

  const visibleImages = [
    ...images.filter((item) => !migratedFiles.has(item.legacyFile)),
    ...cmsImages
  ]

  const visibleVideos = [
    ...videos.filter((item) => !migratedFiles.has(item.legacyFile)),
    ...cmsVideos
  ]

  return (
    <main className="bts-page">
      <section className="bts-hero">
        <span className="section-label">BEHIND THE MUSIC</span>
        <h1>Behind the Sound</h1>
        <p>
          The music is what you hear. The process is the story behind it.
          Explore the studios, projects, milestones and creative moments
          that have shaped my journey.
        </p>
        <a href="#bts-gallery" className="btn primary">
          Explore My Journey
        </a>
      </section>

      <section className="bts-intro">
        <span className="section-label">A JOURNEY THROUGH SOUND</span>
        <h2>Every Sound Has a Story.</h2>
        <p>
          From humble beginnings to creative projects and live performances,
          this is a collection of moments from my journey as a producer and artist.
        </p>
      </section>

      <section className="bts-gallery" id="bts-gallery">
        <div className="section-heading">
          <span className="section-label">THE ARCHIVE</span>
          <h2>Moments Behind the Music</h2>
          <p>
            Studio memories, creative work, milestones and performances.
          </p>
        </div>

        <div className="bts-media-grid">
          {visibleImages.map((item) => (
            <article
              className="bts-media-card"
              key={item.id || item.src}
            >
              <img src={item.src} alt={item.title} loading="lazy" />
              <div className="bts-media-info">
                <span className="bts-category">{item.category}</span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            </article>
          ))}

          {visibleVideos.map((item) => (
            <article
              className="bts-media-card"
              key={item.id || item.src}
            >
              <video
                src={item.src}
                controls
                preload="metadata"
                playsInline
              />
              <div className="bts-media-info">
                <span className="bts-category">{item.category}</span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="bts-music-cta">
        <span className="section-label">HEAR THE RESULTS</span>
        <h2>Curious About the Finished Sound?</h2>
        <p>
          Explore the music, instrumentals and projects that come out
          of the creative process.
        </p>
        <Link to="/music" className="btn primary">
          Explore My Music
        </Link>
      </section>
    </main>
  )
}

export default BehindTheScenes
