import { useState, useEffect } from 'react'
import { Plus, Trash2, Users } from 'lucide-react'
import { customersAPI } from '../api'
import Modal from '../components/Modal'

const EMPTY_FORM = { full_name: '', email: '', phone: '' }

function Customers() {
  const [customers, setCustomers]       = useState([])
  const [loading, setLoading]           = useState(true)
  const [notification, setNotification] = useState(null)
  const [showModal, setShowModal]       = useState(false)
  const [form, setForm]                 = useState(EMPTY_FORM)
  const [errors, setErrors]             = useState({})
  const [submitting, setSubmitting]     = useState(false)

  useEffect(() => { loadCustomers() }, [])

  const notify = (message, type = 'success') => {
    setNotification({ message, type })
    setTimeout(() => setNotification(null), 4000)
  }

  const loadCustomers = async () => {
    try {
      setLoading(true)
      const res = await customersAPI.getAll()
      setCustomers(res.data)
    } catch {
      notify('Failed to load customers', 'error')
    } finally {
      setLoading(false)
    }
  }

  const openAdd = () => {
    setForm(EMPTY_FORM)
    setErrors({})
    setShowModal(true)
  }

  const validate = () => {
    const e = {}
    if (!form.full_name.trim()) e.full_name = 'Full name is required'
    if (!form.email.trim())     e.email     = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email address'
    if (!form.phone.trim())     e.phone     = 'Phone number is required'
    return e
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }

    setSubmitting(true)
    try {
      await customersAPI.create({
        full_name: form.full_name.trim(),
        email:     form.email.trim().toLowerCase(),
        phone:     form.phone.trim(),
      })
      notify('Customer added successfully')
      setShowModal(false)
      loadCustomers()
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to create customer', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (customer) => {
    if (!window.confirm(`Delete "${customer.full_name}"? This cannot be undone.`)) return
    try {
      await customersAPI.delete(customer.id)
      notify('Customer deleted')
      loadCustomers()
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to delete customer', 'error')
    }
  }

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Customers</h1>
          <p className="page-subtitle">Manage your customer database</p>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>
          <Plus size={16} /> Add Customer
        </button>
      </div>

      {notification && (
        <div className={`alert alert-${notification.type}`}>{notification.message}</div>
      )}

      <div className="card">
        {loading ? (
          <div className="loading-state">Loading customers...</div>
        ) : customers.length === 0 ? (
          <div className="empty-state">
            <Users size={48} />
            <h3>No customers yet</h3>
            <p>Add your first customer to start creating orders</p>
            <button className="btn btn-primary" onClick={openAdd}><Plus size={15} /> Add Customer</button>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Full Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id}>
                  <td style={{ color: 'var(--text-muted)' }}>{c.id}</td>
                  <td><strong>{c.full_name}</strong></td>
                  <td>{c.email}</td>
                  <td>{c.phone}</td>
                  <td>{new Date(c.created_at).toLocaleDateString()}</td>
                  <td>
                    <button className="btn btn-sm btn-danger" onClick={() => handleDelete(c)} title="Delete">
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Add Customer">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Full Name *</label>
            <input type="text" className={`form-control${errors.full_name ? ' is-invalid' : ''}`}
              value={form.full_name} onChange={set('full_name')} placeholder="e.g. Jane Doe" />
            {errors.full_name && <span className="error-text">{errors.full_name}</span>}
          </div>

          <div className="form-group">
            <label>Email Address *</label>
            <input type="email" className={`form-control${errors.email ? ' is-invalid' : ''}`}
              value={form.email} onChange={set('email')} placeholder="e.g. jane@example.com" />
            {errors.email && <span className="error-text">{errors.email}</span>}
          </div>

          <div className="form-group">
            <label>Phone Number *</label>
            <input type="tel" className={`form-control${errors.phone ? ' is-invalid' : ''}`}
              value={form.phone} onChange={set('phone')} placeholder="e.g. +1 555 000 0000" />
            {errors.phone && <span className="error-text">{errors.phone}</span>}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : 'Add Customer'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export default Customers
