
import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

const sections = [
  {
    key: "hero",
    title: "Hero Section",
    order: 1,
    fields: [
      { key: "label", label: "Small Label" },
      { key: "heading", label: "Main Heading" },
      { key: "description", label: "Description", multiline: true },
      { key: "primary_button", label: "Primary Button Text" },
      { key: "secondary_button", label: "Secondary Button Text" }
    ],
    defaults: {
      label: "MUSIC • CREATIVITY • SOUND",
      heading: "Welcome to Yung Mora's World of Sound",
      description: "Where sound meets identity. Discover original beats, explore music projects and experience professional music production, recording and sound engineering.",
      primary_button: "Explore My Music",
      secondary_button: "Work With Me"
    }
  },
  {
    key: "featured_album",
    title: "Featured Album",
    order: 2,
    fields: [
      { key: "section_label", label: "Section Label" },
      { key: "section_heading", label: "Section Heading" },
      { key: "section_description", label: "Section Description", multiline: true },
      { key: "album_title", label: "Album Title" },
      { key: "album_status", label: "Album Status" },
      { key: "album_description", label: "Album Description", multiline: true },
      { key: "album_story", label: "Album Story", multiline: true },
      { key: "artwork_path", label: "Artwork Path" },
      { key: "button_text", label: "Button Text" }
    ],
    defaults: {
      section_label: "THE NEXT CHAPTER",
      section_heading: "Introducing PACE SETTER",
      section_description: "A new musical chapter shaped by different sounds, moods and creative experiences.",
      album_title: "PACE SETTER",
      album_status: "UPCOMING ALBUM",
      album_description: "Every sound has a story. Every mood has a rhythm. PACE SETTER brings together different musical directions and creative expressions in one project.",
      album_story: "This is the next chapter of my journey as a producer and artist. More than an album, it's a statement of sound, identity and creative evolution.",
      artwork_path: "images/hero.png",
      button_text: "Explore My Music"
    }
  },
  {
    key: "services_intro",
    title: "Services Introduction",
    order: 3,
    fields: [
      { key: "section_label", label: "Section Label" },
      { key: "heading", label: "Section Heading" },
      { key: "description", label: "Description", multiline: true },
      { key: "cta_description", label: "Enquiry Description", multiline: true },
      { key: "cta_button", label: "Enquiry Button Text" }
    ],
    defaults: {
      section_label: "PROFESSIONAL SERVICES",
      heading: "Bring Your Sound to Life",
      description: "Whether you're starting with an idea, recording a song, or preparing a finished track for release, let's get your sound where it needs to be.",
      cta_description: "Have a unique project or need more than one service? Let's discuss your vision and find the right approach.",
      cta_button: "Start a Project Enquiry"
    }
  },
  {
    key: "booking_info",
    title: "Flexible Booking & Pricing",
    order: 4,
    fields: [
      { key: "section_label", label: "Section Label" },
      { key: "heading", label: "Section Heading" },
      { key: "description", label: "Introduction", multiline: true },
      { key: "studio_title", label: "Studio Booking Title" },
      { key: "studio_description", label: "Studio Booking Description", multiline: true },
      { key: "location_title", label: "On-Location Title" },
      { key: "location_description", label: "On-Location Description", multiline: true },
      { key: "remote_title", label: "Remote Collaboration Title" },
      { key: "remote_description", label: "Remote Collaboration Description", multiline: true },
      { key: "pricing_title", label: "Pricing Note Heading" },
      { key: "pricing_description", label: "Pricing Note", multiline: true },
      { key: "additional_costs", label: "Additional Costs Note", multiline: true },
      { key: "payment_title", label: "Payment Heading" },
      { key: "payment_description", label: "Payment Terms", multiline: true },
      { key: "payment_details", label: "Additional Payment Details", multiline: true },
      { key: "button_text", label: "Button Text" }
    ],
    defaults: {
      section_label: "FLEXIBLE BOOKING",
      heading: "Professional Services, Your Way",
      description: "Every project is different. Final quotations are tailored to your requirements, location and budget.",
      studio_title: "Studio Bookings",
      studio_description: "Visit the studio for recording and production sessions under an agreed booking arrangement.",
      location_title: "On-Location Services",
      location_description: "Services can be arranged at your preferred location. Transport, setup and other logistics may affect the final quotation.",
      remote_title: "Remote Collaboration",
      remote_description: "Work with me remotely on music production, recording support, mixing and mastering. Deliverables and collaboration requirements determine the final quote.",
      pricing_title: "Flexible Pricing for Independent Artists",
      pricing_description: "Working with a smaller budget? Let's discuss a practical arrangement. Depending on your requirements, we can adjust the project scope, session duration or deliverables to suit your budget without compromising professional standards.",
      additional_costs: "Prices are starting references, not fixed quotations. Additional travel, equipment setup, accommodation and logistics costs may apply where necessary.",
      payment_title: "Booking & Payment",
      payment_description: "A 50% deposit confirms your booking. For larger projects, milestone payments may be arranged. The remaining balance is payable before final delivery of unwatermarked files.",
      payment_details: "Project scope, included revisions, deliverables and payment arrangements are agreed before work begins. Simple projects may use a 50/50 payment arrangement.",
      button_text: "Discuss Your Project"
    }
  },
  {
    key: "genre_poll",
    title: "Community Genre Poll",
    order: 5,
    fields: [
      { key: "section_label", label: "Section Label" },
      { key: "heading", label: "Main Heading" },
      { key: "description", label: "Description", multiline: true },
      { key: "genres_heading", label: "Genres Heading" },
      { key: "reasons_heading", label: "Reasons Heading" },
      { key: "reasons_description", label: "Reasons Description" },
      { key: "comment_label", label: "Comment Field Label" },
      { key: "vote_button", label: "Vote Button Text" },
      { key: "results_label", label: "Results Section Label" },
      { key: "results_heading", label: "Results Heading" },
      { key: "results_description", label: "Results Description" }
    ],
    defaults: {
      section_label: "THE MUSIC COMMUNITY",
      heading: "What's Your Sound?",
      description: "Music speaks differently to everybody. Vote for the genres you love and tell us what makes them special to you.",
      genres_heading: "Your favorite genres",
      reasons_heading: "What makes you love your genre?",
      reasons_description: "Pick what connects with you. There are no wrong answers.",
      comment_label: "Want to say more? (Optional)",
      vote_button: "Cast Your Vote",
      results_label: "COMMUNITY VIBE CHECK",
      results_heading: "What Everyone's Listening To",
      results_description: "See which sounds are connecting with the community."
    }
  },
  {
    key: "final_cta",
    title: "Final Call to Action",
    order: 6,
    fields: [
      { key: "heading", label: "Heading" },
      { key: "description", label: "Description", multiline: true },
      { key: "button_text", label: "Button Text" }
    ],
    defaults: {
      heading: "Let's Create Something That Lasts.",
      description: "Have a project in mind? Let's turn your musical ideas into something worth listening to.",
      button_text: "Get In Touch"
    }
  }
];

const HomepageManager = () => {
  const [records, setRecords] = useState([]);
  const [selectedKey, setSelectedKey] = useState(sections[0].key);
  const [form, setForm] = useState(sections[0].defaults);
  const [status, setStatus] = useState("draft");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const selectedSection = sections.find(
    (section) => section.key === selectedKey
  );

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      try {
        const { data, error: fetchError } = await supabase
          .from("homepage_content")
          .select("*")
          .order("display_order", { ascending: true });

        if (fetchError) throw fetchError;
        if (!active) return;

        const nextRecords = data || [];
        setRecords(nextRecords);

        const section = sections[0];
        const record = nextRecords.find(
          (item) => item.section_key === section.key
        );

        setForm({
          ...section.defaults,
          ...(record?.content || {})
        });
        setStatus(record?.status || "draft");
      } catch (err) {
        if (active) {
          setError(`Could not load homepage sections: ${err.message}`);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    load();

    return () => {
      active = false;
    };
  }, []);

  const handleSectionChange = (key) => {
    const section = sections.find((item) => item.key === key);
    if (!section) return;

    const record = records.find((item) => item.section_key === key);
    setSelectedKey(key);
    setForm({
      ...section.defaults,
      ...(record?.content || {})
    });
    setStatus(record?.status || "draft");
  };

  const updateField = (key, value) => {
    setForm((current) => ({
      ...current,
      [key]: value
    }));
  };

  const handleSave = async () => {
    if (!selectedSection || saving) return;

    setSaving(true);
    setMessage("");
    setError("");

    const sectionData = {
      section_key: selectedKey,
      section_title: selectedSection.title,
      content: form,
      display_order: selectedSection.order,
      status,
      updated_at: new Date().toISOString()
    };

    try {
      const { data, error: saveError } = await supabase
        .from("homepage_content")
        .upsert(sectionData, { onConflict: "section_key" })
        .select()
        .single();

      if (saveError) throw saveError;

      setRecords((current) => {
        const remaining = current.filter(
          (item) => item.section_key !== selectedKey
        );

        return [...remaining, data].sort(
          (a, b) => a.display_order - b.display_order
        );
      });

      setMessage(`${selectedSection.title} saved successfully as ${status.toUpperCase()}.`);
    } catch (err) {
      setError(`Save failed: ${err.message || "Unknown error"}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h1>Homepage Manager</h1>
        <p>
          Manage homepage text and content sections without
          changing the existing website design.
        </p>
      </div>

      {message && (
        <p className="success-message" role="status" aria-live="polite">
          {message}
        </p>
      )}

      {error && (
        <p className="error-message" role="alert" aria-live="assertive">
          {error}
        </p>
      )}

      <div className="admin-form">
        <div className="form-group">
          <label htmlFor="homepage-section">
            Select Homepage Section
          </label>

          <select
            id="homepage-section"
            value={selectedKey}
            onChange={(event) => handleSectionChange(event.target.value)}
          >
            {sections.map((section) => (
              <option key={section.key} value={section.key}>
                {section.title}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p>Loading homepage content...</p>
        ) : (
          <>
            <h2>{selectedSection.title}</h2>

            {selectedSection.fields.map((field) => (
              <div className="form-group" key={field.key}>
                <label htmlFor={`homepage-${field.key}`}>
                  {field.label}
                </label>

                {field.multiline ? (
                  <textarea
                    id={`homepage-${field.key}`}
                    rows={4}
                    value={form[field.key] || ""}
                    onChange={(event) =>
                      updateField(field.key, event.target.value)
                    }
                  />
                ) : (
                  <input
                    id={`homepage-${field.key}`}
                    type="text"
                    value={form[field.key] || ""}
                    onChange={(event) =>
                      updateField(field.key, event.target.value)
                    }
                  />
                )}
              </div>
            ))}

            <div className="form-group">
              <label htmlFor="homepage-status">
                Publication Status
              </label>

              <select
                id="homepage-status"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <button
              type="button"
              className="btn primary"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? "Saving..." : "Save Section"}
            </button>
          </>
        )}
      </div>

      <div className="admin-list">
        <h2>Homepage Sections</h2>

        {records.length === 0 && !loading && (
          <p>No homepage sections have been saved yet.</p>
        )}

        {records.map((record) => (
          <div className="admin-list-item" key={record.id}>
            <div>
              <h3>{record.section_title}</h3>
              <p>Section: {record.section_key}</p>
            </div>

            <span className={`status-badge ${record.status}`}>
              {record.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default HomepageManager;
