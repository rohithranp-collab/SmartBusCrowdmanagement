import React, { useState } from 'react';
import { adminApi } from '../../services/api.js';
import { useApi } from '../../hooks/useApi.js';
import { LoadingSpinner, EmptyState, ErrorState } from '../../components/common/StatusStates.jsx';
import { Plus, Edit, Trash2, Radio, Cpu } from 'lucide-react';

function SensorManagementPage() {
  const [tab, setTab] = useState('gateways');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({});
  const [formError, setFormError] = useState('');

  const { data: gwData, loading: gwLoading, error: gwError, refetch: refetchGw } = useApi(() => adminApi.getGateways({ page_size: 50 }));
  const { data: sensorData, loading: sensorLoading, error: sensorError, refetch: refetchSensors } = useApi(() => adminApi.getSensors({ page_size: 50 }));

  const handleCreateGateway = async (e) => {
    e.preventDefault(); setFormError('');
    try {
      await adminApi.createGateway(form);
      setShowModal(false); refetchGw();
    } catch (err) { setFormError(err.message); }
  };

  const handleCreateSensor = async (e) => {
    e.preventDefault(); setFormError('');
    try {
      await adminApi.createSensor(form);
      setShowModal(false); refetchSensors();
    } catch (err) { setFormError(err.message); }
  };

  const handleDeleteGateway = async (id) => {
    if (!window.confirm('Delete this gateway and its sensors?')) return;
    try { await adminApi.deleteGateway(id); refetchGw(); refetchSensors(); } catch (err) { alert(err.message); }
  };

  const handleDeleteSensor = async (id) => {
    if (!window.confirm('Delete this sensor?')) return;
    try { await adminApi.deleteSensor(id); refetchSensors(); } catch (err) { alert(err.message); }
  };

  return (
    <div>
      {/* Tabs */}
      <div style={{ display: 'flex', gap: 'var(--space-sm)', marginBottom: 'var(--space-lg)', borderBottom: '2px solid var(--color-border)' }}>
        {[{ key: 'gateways', label: 'Gateways', icon: Radio }, { key: 'sensors', label: 'Sensors', icon: Cpu }].map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => setTab(key)} style={{
            padding: '0.75rem 1.25rem', background: 'none', border: 'none', cursor: 'pointer',
            fontWeight: tab === key ? 700 : 400, color: tab === key ? 'var(--color-primary)' : 'var(--color-text-muted)',
            borderBottom: tab === key ? '2px solid var(--color-primary)' : '2px solid transparent', marginBottom: '-2px',
            display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: 'var(--text-sm)',
          }}>
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      {/* Gateways Tab */}
      {tab === 'gateways' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-md)' }}>
            <h3 style={{ color: 'var(--color-primary)' }}>Sensor Gateways</h3>
            <button className="btn btn-primary btn-sm" onClick={() => { setForm({ gateway_identifier: '', bus_id: '', status: 'offline' }); setFormError(''); setShowModal('gateway'); }}>
              <Plus size={14} /> Add Gateway
            </button>
          </div>
          {gwLoading ? <LoadingSpinner /> : gwError ? <ErrorState message={gwError} /> : gwData?.items?.length === 0 ? (
            <EmptyState title="No gateways" message="Add a sensor gateway." />
          ) : (
            <div className="card"><div className="table-container">
              <table className="table">
                <thead><tr><th>Identifier</th><th>Bus ID</th><th>Status</th><th>Firmware</th><th>Actions</th></tr></thead>
                <tbody>
                  {gwData?.items?.map((gw) => (
                    <tr key={gw.id}>
                      <td style={{ fontWeight: 600 }}>{gw.gateway_identifier}</td>
                      <td>{gw.bus_id ? gw.bus_id.substring(0, 15) : '—'}</td>
                      <td><span className={`badge badge-${gw.status}`}>{gw.status}</span></td>
                      <td>{gw.firmware_version || '—'}</td>
                      <td><button className="btn btn-danger btn-sm" onClick={() => handleDeleteGateway(gw.id)}><Trash2 size={14} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div></div>
          )}
        </div>
      )}

      {/* Sensors Tab */}
      {tab === 'sensors' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-md)' }}>
            <h3 style={{ color: 'var(--color-primary)' }}>Sensors</h3>
            <button className="btn btn-primary btn-sm" onClick={() => { setForm({ sensor_identifier: '', gateway_id: '', sensor_type: 'IR_BEAM', position: 'entry', status: 'offline' }); setFormError(''); setShowModal('sensor'); }}>
              <Plus size={14} /> Add Sensor
            </button>
          </div>
          {sensorLoading ? <LoadingSpinner /> : sensorError ? <ErrorState message={sensorError} /> : sensorData?.items?.length === 0 ? (
            <EmptyState title="No sensors" message="Add a sensor to a gateway." />
          ) : (
            <div className="card"><div className="table-container">
              <table className="table">
                <thead><tr><th>Identifier</th><th>Gateway</th><th>Type</th><th>Position</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {sensorData?.items?.map((s) => (
                    <tr key={s.id}>
                      <td style={{ fontWeight: 600 }}>{s.sensor_identifier}</td>
                      <td>{s.gateway_id?.substring(0, 15)}</td>
                      <td>{s.sensor_type}</td>
                      <td><span className={`badge ${s.position === 'entry' ? 'badge-active' : 'badge-moderate'}`}>{s.position}</span></td>
                      <td><span className={`badge badge-${s.status}`}>{s.status}</span></td>
                      <td><button className="btn btn-danger btn-sm" onClick={() => handleDeleteSensor(s.id)}><Trash2 size={14} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div></div>
          )}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">{showModal === 'gateway' ? 'Add Gateway' : 'Add Sensor'}</h3>
            {formError && <div className="alert alert-danger">{formError}</div>}
            <form onSubmit={showModal === 'gateway' ? handleCreateGateway : handleCreateSensor}>
              {showModal === 'gateway' ? (
                <>
                  <div className="form-group"><label className="form-label">Gateway Identifier *</label>
                    <input className="form-input" value={form.gateway_identifier} onChange={(e) => setForm({ ...form, gateway_identifier: e.target.value })} required /></div>
                  <div className="form-group"><label className="form-label">Bus ID</label>
                    <input className="form-input" value={form.bus_id} onChange={(e) => setForm({ ...form, bus_id: e.target.value })} /></div>
                </>
              ) : (
                <>
                  <div className="form-group"><label className="form-label">Sensor Identifier *</label>
                    <input className="form-input" value={form.sensor_identifier} onChange={(e) => setForm({ ...form, sensor_identifier: e.target.value })} required /></div>
                  <div className="form-group"><label className="form-label">Gateway ID *</label>
                    <input className="form-input" value={form.gateway_id} onChange={(e) => setForm({ ...form, gateway_id: e.target.value })} required /></div>
                  <div className="grid-2">
                    <div className="form-group"><label className="form-label">Type</label>
                      <select className="form-select" value={form.sensor_type} onChange={(e) => setForm({ ...form, sensor_type: e.target.value })}>
                        <option value="IR_BEAM">IR Beam</option><option value="TOF">Time of Flight</option><option value="ULTRASONIC">Ultrasonic</option>
                      </select></div>
                    <div className="form-group"><label className="form-label">Position</label>
                      <select className="form-select" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })}>
                        <option value="entry">Entry</option><option value="exit">Exit</option>
                      </select></div>
                  </div>
                </>
              )}
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default SensorManagementPage;
