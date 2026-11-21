import React, { useState } from 'react';
import { adminApi } from '../../services/api.js';
import { useApi } from '../../hooks/useApi.js';
import { LoadingSpinner, EmptyState, ErrorState } from '../../components/common/StatusStates.jsx';
import { Plus, Edit, Trash2, RotateCcw } from 'lucide-react';
import { getCrowdInfo } from '../../utils/helpers.js';

function BusManagementPage() {
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editBus, setEditBus] = useState(null);
  const [form, setForm] = useState({ registration_number: '', capacity: 50, display_name: '', fleet_number: '', vehicle_type: '', is_active: true });
  const [formError, setFormError] = useState('');

  const { data, loading, error, refetch } = useApi(() => adminApi.getBuses({ page, page_size: 20 }), [page]);
  const { data: snapshots } = useApi(() => adminApi.getSnapshots());

  const snapshotMap = {};
  if (snapshots) snapshots.forEach(s => { snapshotMap[s.bus_id] = s; });

  const openCreate = () => { setEditBus(null); setForm({ registration_number: '', capacity: 50, display_name: '', fleet_number: '', vehicle_type: '', is_active: true }); setFormError(''); setShowModal(true); };
  const openEdit = (bus) => { setEditBus(bus); setForm({ registration_number: bus.registration_number, capacity: bus.capacity, display_name: bus.display_name || '', fleet_number: bus.fleet_number || '', vehicle_type: bus.vehicle_type || '', is_active: bus.is_active }); setFormError(''); setShowModal(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      const payload = { ...form, capacity: parseInt(form.capacity) };
      if (!payload.display_name) delete payload.display_name;
      if (!payload.fleet_number) delete payload.fleet_number;
      if (!payload.vehicle_type) delete payload.vehicle_type;
      if (editBus) { await adminApi.updateBus(editBus.id, payload); }
      else { await adminApi.createBus(payload); }
      setShowModal(false); refetch();
    } catch (err) { setFormError(err.message); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this bus?')) return;
    try { await adminApi.deleteBus(id); refetch(); } catch (err) { alert(err.message); }
  };

  const handleReset = async (busId) => {
    if (!window.confirm('Reset occupancy to 0?')) return;
    try { await adminApi.resetOccupancy(busId); refetch(); } catch (err) { alert(err.message); }
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-lg)' }}>
        <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--color-primary)' }}>Bus Fleet Management</h2>
        <button className="btn btn-primary" onClick={openCreate}><Plus size={16} /> Add Bus</button>
      </div>

      {data?.items?.length === 0 ? (
        <EmptyState title="No buses" message="Add your first bus to get started." />
      ) : (
        <div className="card">
          <div className="table-container">
            <table className="table">
              <thead><tr><th>Registration</th><th>Display Name</th><th>Capacity</th><th>Status</th><th>Occupancy</th><th>Level</th><th>Actions</th></tr></thead>
              <tbody>
                {data?.items?.map((bus) => {
                  const snap = snapshotMap[bus.id];
                  const crowd = snap ? getCrowdInfo(snap.crowd_level) : null;
                  return (
                    <tr key={bus.id}>
                      <td style={{ fontWeight: 600 }}>{bus.registration_number}</td>
                      <td>{bus.display_name || '—'}</td>
                      <td>{bus.capacity}</td>
                      <td><span className={`badge ${bus.is_active ? 'badge-active' : 'badge-inactive'}`}>{bus.is_active ? 'Active' : 'Inactive'}</span></td>
                      <td>{snap ? `${snap.current_occupancy}/${snap.capacity}` : '—'}</td>
                      <td>{crowd ? <span className={`badge ${crowd.className}`}>{crowd.label}</span> : '—'}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <button className="btn btn-secondary btn-sm" onClick={() => openEdit(bus)} title="Edit"><Edit size={14} /></button>
                          <button className="btn btn-secondary btn-sm" onClick={() => handleReset(bus.id)} title="Reset occupancy"><RotateCcw size={14} /></button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(bus.id)} title="Delete"><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {data?.total_pages > 1 && (
            <div className="pagination">
              <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <span style={{ fontSize: 'var(--text-sm)' }}>Page {data.page} of {data.total_pages}</span>
              <button disabled={page >= data.total_pages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          )}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">{editBus ? 'Edit Bus' : 'Add New Bus'}</h3>
            {formError && <div className="alert alert-danger">{formError}</div>}
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Registration Number *</label>
                <input className="form-input" value={form.registration_number} onChange={(e) => setForm({ ...form, registration_number: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Display Name</label>
                <input className="form-input" value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Capacity *</label>
                  <input type="number" className="form-input" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} min="1" max="500" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Vehicle Type</label>
                  <input className="form-input" value={form.vehicle_type} onChange={(e) => setForm({ ...form, vehicle_type: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Fleet Number</label>
                <input className="form-input" value={form.fleet_number} onChange={(e) => setForm({ ...form, fleet_number: e.target.value })} />
              </div>
              <div className="form-group">
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                  Active
                </label>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editBus ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default BusManagementPage;
