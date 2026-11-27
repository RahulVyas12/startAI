import React from 'react';
import '../../styles/components.css';

const colorMap = {
  Pending: 'badge-warning',
  Accepted: 'badge-success',
  Rejected: 'badge-danger',
  'In Progress': 'badge-info',
  Completed: 'badge-success',
  Achieved: 'badge-success',
  Interested: 'badge-success',
  Declined: 'badge-danger',
  Founder: 'badge-primary',
  Mentor: 'badge-info',
  Investor: 'badge-success',
  Admin: 'badge-danger',
  Idea: 'badge-gray',
  MVP: 'badge-primary',
  Growth: 'badge-success',
  Scaling: 'badge-warning',
};

export default function Badge({ label, variant }) {
  const cls = variant || colorMap[label] || 'badge-gray';
  return <span className={`badge ${cls}`}>{label}</span>;
}
