
function ManagementPage({ title, description }) {
  return (
    <main className="admin-dashboard">
      <header>
        <p>YUNG MORA CMS</p>
        <h1>{title}</h1>
        <p>{description}</p>
      </header>

      <section className="dashboard-overview">
        <h2>Management Workspace</h2>
        <p>
          This section is ready for its management tools.
          Content creation, editing, publishing and deletion
          features will be added here.
        </p>
      </section>
    </main>
  )
}

export default ManagementPage
