export const AdminPage = () => {
  return (
    <section className="panel">
      <h2>Admin Controls</h2>
      <p className="muted">
        Admin tools will manage role assignments, audit logs, and exceptional
        overrides for review decision ties. Database-level audit tables and
        triggers are already included in this implementation wave.
      </p>
      <ul>
        <li>Role assignment policy: only admin can grant admin/organizer roles.</li>
        <li>Critical actions are append-only in audit logs.</li>
        <li>Submission unlock and review override require reason logging.</li>
      </ul>
    </section>
  )
}
