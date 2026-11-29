import React, { useState } from 'react';
import { adminApi } from '../../services/api.js';
import { useApi, useAutoRefresh } from '../../hooks/useApi.js';
import { LoadingSpinner, EmptyState, ErrorState } from '../../components/common/StatusStates.jsx';
import { Plus, Edit, Trash2, Radio, Cpu } from 'lucide-react';

function SensorManagementPage() {
  const [tab, setTab] = useState('gateways');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({});
  const [formError, setFormError] = useState('');
  const [editingGateway, setEditingGateway] = useState(null);

  const { data: gwData, loading: gwLoading, error: gwError, refetch: refetchGw } = useAutoRefresh(() => adminApi.getGateways({ page_size: 50 }), 10000);
  const { data: sensorData, loading: sensorLoading, error: sensorError, refetch: refetchSensors } = useApi(() => adminApi.getSensors({ page_size: 50 }));
  const { data: buses } = useApi(() => adminApi.getBuses({ page_size: 100, is_active: true }));

  const handleCreateGateway = async (e) => {
    e.preventDefault(); setFormError('');
    try {
      await adminApi.createGateway(form);
      setShowModal(false); refetchGw();
    } catch (err) { setFormError(err.message); }
  };

  const handleUpdateGateway = async (e) => {
    e.preventDefault(); setFormError('');
    try {
      await adminApi.updateGateway(editingGateway.id, {
        bus_id: form.bus_id || null,
        serial_port: form.serial_port || null,
        baud_rate: form.baud_rate ? Number(form.baud_rate) : null,
      });
      setShowModal(false); setEditingGateway(null); refetchGw();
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
    if (!window.confirm('Disconnect this gateway from its bus? Sensor configuration and passenger history will be retained.')) return;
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
            <button className="btn btn-primary btn-sm" onClick={() => { setEditingGateway(null); setForm({ gateway_identifier: '', bus_id: '', status: 'offline' }); setFormError(''); setShowModal('gateway'); }}>
              <Plus size={14} /> Add Gateway
            </button>
          </div>
          {gwLoading ? <LoadingSpinner /> : gwError ? <ErrorState message={gwError} /> : gwData?.items?.length === 0 ? (
            <EmptyState title="No gateways" message="Add a sensor gateway." />
          ) : (
            <div className="card"><div className="table-container">
              <table className="table">
                <thead><tr><th>Identifier</th><th>Bus ID</th><th>Serial</th><th>Status</th><th>Last seen</th><th>Actions</th></tr></thead>
                <tbody>
                  {gwData?.items?.map((gw) => (
                    <tr key={gw.id}>
                      <td style={{ fontWeight: 600 }}>{gw.gateway_identifier}</td>
                      <td>{gw.bus_id ? (buses?.items?.find(b => b.id === gw.bus_id)?.registration_number || gw.bus_id.substring(0, 15)) : '—'}</td>
                      <td>{gw.serial_port ? `${gw.serial_port} @ ${gw.baud_rate}` : 'Not configured'}</td>
                      <td><span className={`badge ${gw.connection_state === 'connected' ? 'badge-active' : gw.connection_state === 'error' ? 'badge-stale' : 'badge-delayed'}`}>{gw.connection_state?.replace('_', ' ') || 'assigned_offline'}</span>{gw.last_error && <div className="text-danger">{gw.last_error}</div>}</td>
                      <td>{gw.last_seen_at ? new Date(gw.last_seen_at).toLocaleString() : 'Never'}{gw.last_count != null ? <div>Last count: {gw.last_count} · {gw.last_count_at ? new Date(gw.last_count_at).toLocaleString() : ''}</div> : <div>No passenger count data</div>}</td>
                      <td><div style={{ display: 'flex', gap: '4px' }}><button className="btn btn-secondary btn-sm" title="Reassign or disconnect" onClick={() => { setEditingGateway(gw); setForm({ bus_id: gw.bus_id || '', serial_port: gw.serial_port || '', baud_rate: gw.baud_rate || '' }); setFormError(''); setShowModal('gateway-edit'); }}><Edit size={14} /></button><button className="btn btn-danger btn-sm" title="Disconnect while preserving history" onClick={() => handleDeleteGateway(gw.id)}><Trash2 size={14} /></button></div></td>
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
                  {sensorData?.items?.map((s) => {
                    const sensorGateway = gwData?.items?.find(g => g.id === s.gateway_id);
                    return <tr key={s.id}>
                      <td style={{ fontWeight: 600 }}>{s.sensor_identifier}</td>
                      <td>{s.gateway_id?.substring(0, 15)}</td>
                      <td>{s.sensor_type}</td>
                      <td><span className={`badge ${s.position === 'entry' ? 'badge-active' : 'badge-moderate'}`}>{s.position}</span></td>
                      <td><span className={`badge ${sensorGateway?.connection_state === 'connected' ? 'badge-active' : sensorGateway?.connection_state === 'error' ? 'badge-stale' : 'badge-delayed'}`}>{sensorGateway?.connection_state?.replace('_', ' ') || 'assigned_offline'}</span></td>
                      <td><button className="btn btn-danger btn-sm" onClick={() => handleDeleteSensor(s.id)}><Trash2 size={14} /></button></td>
                    </tr>;
                  })}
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
            <h3 className="modal-title">{showModal === 'gateway-edit' ? 'Reassign / Configure Gateway' : showModal === 'gateway' ? 'Add Gateway' : 'Add Sensor'}</h3>
            {formError && <div className="alert alert-danger">{formError}</div>}
            <form onSubmit={showModal === 'gateway-edit' ? handleUpdateGateway : showModal === 'gateway' ? handleCreateGateway : handleCreateSensor}>
              {showModal === 'gateway-edit' ? (
                <>
                  <div className="form-group"><label className="form-label">Gateway</label><input className="form-input" value={editingGateway?.gateway_identifier || ''} disabled /></div>
                  <div className="form-group"><label className="form-label">Assigned bus (choose Unassigned to disconnect)</label><select className="form-select" value={form.bus_id} onChange={(e) => setForm({ ...form, bus_id: e.target.value })}><option value="">Unassigned</option>{buses?.items?.map(bus => <option key={bus.id} value={bus.id}>{bus.registration_number}</option>)}</select></div>
                  <div className="grid-2"><div className="form-group"><label className="form-label">Serial port</label><input className="form-input" value={form.serial_port} onChange={(e) => setForm({ ...form, serial_port: e.target.value })} /></div><div className="form-group"><label className="form-label">Baud rate</label><input type="number" min="300" max="2000000" className="form-input" value={form.baud_rate} onChange={(e) => setForm({ ...form, baud_rate: e.target.value })} /></div></div>
                  <p className="alert alert-info">Changing the bus or serial settings clears the previous connection. The local bridge must reconnect to confirm the new state.</p>
                </>
              ) : showModal === 'gateway' ? (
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
                <button type="submit" className="btn btn-primary">{showModal === 'gateway-edit' ? 'Save association' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default SensorManagementPage;
