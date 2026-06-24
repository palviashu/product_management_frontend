import { useState, useEffect } from 'react'
import { Plus, Edit2, Trash2, Package } from 'lucide-react'
import { productsAPI } from '../api'
import Modal from '../components/Modal'

const EMPTY_FORM = { name: '', sku: '', price: '', quantity: '' }

function Products() {
  const [products, setProducts]         = useState([])
  const [loading, setLoading]           = useState(true)
  const [notification, setNotification] = useState(null)
  const [showModal, setShowModal]       = useState(false)
  const [editing, setEditing]           = useState(null)
  const [form, setForm]                 = useState(EMPTY_FORM)
  const [errors, setErrors]             = useState({})
  const [submitting, setSubmitting]     = useState(false)

  useEffect(() => { loadProducts() }, [])

  const notify = (message, type = 'success') => {
    setNotification({ message, type })
    setTimeout(() => setNotification(null), 4000)
  }

  const loadProducts = async () => {
    try {
      setLoading(true)
      const res = await productsAPI.getAll()
      setProducts(res.data)
    } catch {
      notify('Failed to load products', 'error')
    } finally {
      setLoading(false)
    }
  }

  const openAdd = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setErrors({})
    setShowModal(true)
  }

  const openEdit = (product) => {
    setEditing(product)
    setForm({
      name: product.name,
      sku: product.sku,
      price: String(product.price),
      quantity: String(product.quantity),
    })
    setErrors({})
    setShowModal(true)
  }

  const validate = () => {
    const e = {}
    if (!form.name.trim())                           e.name     = 'Name is required'
    if (!form.sku.trim())                            e.sku      = 'SKU is required'
    if (form.price === '' || isNaN(Number(form.price)) || Number(form.price) < 0) e.price    = 'Valid non-negative price required'
    if (form.quantity === '' || isNaN(Number(form.quantity)) || Number(form.quantity) < 0 || !Number.isInteger(Number(form.quantity))) e.quantity = 'Valid non-negative integer required'
    return e
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }

    setSubmitting(true)
    const payload = {
      name:     form.name.trim(),
      sku:      form.sku.trim(),
      price:    Number(form.price),
      quantity: parseInt(form.quantity, 10),
    }
    try {
      if (editing) {
        await productsAPI.update(editing.id, payload)
        notify('Product updated successfully')
      } else {
        await productsAPI.create(payload)
        notify('Product created successfully')
      }
      setShowModal(false)
      loadProducts()
    } catch (err) {
      notify(err.response?.data?.detail || 'Operation failed', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return
    try {
      await productsAPI.delete(product.id)
      notify('Product deleted')
      loadProducts()
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to delete product', 'error')
    }
  }

  const stockBadge = (qty) => {
    if (qty === 0) return <span className="badge badge-danger">Out of Stock</span>
    if (qty <= 10) return <span className="badge badge-warning">Low Stock</span>
    return <span className="badge badge-success">In Stock</span>
  }

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Products</h1>
          <p className="page-subtitle">Manage your product catalog and inventory</p>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>
          <Plus size={16} /> Add Product
        </button>
      </div>

      {notification && (
        <div className={`alert alert-${notification.type}`}>{notification.message}</div>
      )}

      <div className="card">
        {loading ? (
          <div className="loading-state">Loading products...</div>
        ) : products.length === 0 ? (
          <div className="empty-state">
            <Package size={48} />
            <h3>No products yet</h3>
            <p>Add your first product to start tracking inventory</p>
            <button className="btn btn-primary" onClick={openAdd}><Plus size={15} /> Add Product</button>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Name</th>
                <th>SKU</th>
                <th>Price</th>
                <th>Qty</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td style={{ color: 'var(--text-muted)' }}>{p.id}</td>
                  <td><strong>{p.name}</strong></td>
                  <td><span className="sku">{p.sku}</span></td>
                  <td>${p.price.toFixed(2)}</td>
                  <td>{p.quantity}</td>
                  <td>{stockBadge(p.quantity)}</td>
                  <td>
                    <div className="action-buttons">
                      <button className="btn btn-sm btn-secondary" onClick={() => openEdit(p)} title="Edit">
                        <Edit2 size={14} />
                      </button>
                      <button className="btn btn-sm btn-danger" onClick={() => handleDelete(p)} title="Delete">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editing ? 'Edit Product' : 'Add Product'}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Product Name *</label>
            <input type="text" className={`form-control${errors.name ? ' is-invalid' : ''}`}
              value={form.name} onChange={set('name')} placeholder="e.g. Wireless Keyboard" />
            {errors.name && <span className="error-text">{errors.name}</span>}
          </div>

          <div className="form-group">
            <label>SKU / Code *</label>
            <input type="text" className={`form-control${errors.sku ? ' is-invalid' : ''}`}
              value={form.sku} onChange={set('sku')} placeholder="e.g. WK-001" />
            {errors.sku && <span className="error-text">{errors.sku}</span>}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Price ($) *</label>
              <input type="number" step="0.01" min="0" className={`form-control${errors.price ? ' is-invalid' : ''}`}
                value={form.price} onChange={set('price')} placeholder="0.00" />
              {errors.price && <span className="error-text">{errors.price}</span>}
            </div>
            <div className="form-group">
              <label>Quantity *</label>
              <input type="number" min="0" step="1" className={`form-control${errors.quantity ? ' is-invalid' : ''}`}
                value={form.quantity} onChange={set('quantity')} placeholder="0" />
              {errors.quantity && <span className="error-text">{errors.quantity}</span>}
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : editing ? 'Update Product' : 'Create Product'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export default Products
