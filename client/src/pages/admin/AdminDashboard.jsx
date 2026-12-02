export default function AdminDashboard() {
  const cards = [
    { label: 'Assessment Format', value: '25 MCQs / 45 Mins' },
    { label: 'Interview Window', value: '9:00 AM – 5:00 PM' },
    { label: 'Proctoring Policy', value: '2 Warnings → Auto-Submit' },
    { label: 'Database Models', value: '9 Collections Ready' },
  ];

  return (
    <div>
      <span className="auth-eyebrow">Overview</span>
      <h1 className="auth-title">Admin Dashboard</h1>
      <p className="auth-subtitle">
        Authentication and database schemas are ready for CRUD, slot booking, and 25-MCQ AI assessments.
      </p>

      <div className="admin-stats-grid">
        {cards.map((item) => (
          <div key={item.label} className="admin-stat-card">
            <p className="admin-stat-label">{item.label}</p>
            <p className="admin-stat-value">{item.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}