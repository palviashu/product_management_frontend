import { useState, useEffect } from 'react'
import { Plus, Trash2, Eye, ShoppingCart, X } from 'lucide-react'
import { ordersAPI, customersAPI, productsAPI } from '../api'
import Modal from '../components/Modal'

const EMPTY_ITEM = { product_id: '', quantity: 1 }

function Orders() {
  const [orders, setOrders]             = useState([])
  const [customers, setCustomers]       = useState([])
  const [products, setProducts]         = useState([])
  const [loading, setLoading]           = useState(true)
  const [notification, setNotification] = useState(null)

  const [showCreate, setShowCreate] = useState(false)
  const [showDetails, setShowDetails] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState(null)

  const [orderForm, setOrderForm] = useState({ customer_id: '', items: [{ ...EMPTY_ITEM }] })
  const [formErrors, setFormErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    Promise.all([loadOrders(), loadCustomers(), loadProducts()])
  }, [])

  const notify = (message, type = 'success') => {
    setNotification({ message, type })
    setTimeout(() => setNotification(null), 4000)
  }

  const loadOrders = async () => {
    try {
      setLoading(true)
      const res = await ordersAPI.getAll()
      setOrders(res.data)
    } catch {
      notify('Failed to load orders', 'error')
    } finally {
      setLoading(false)
    }
  }

  const loadCustomers = async () => {
    try {
      const res = await customersAPI.getAll()
      setCustomers(res.data)
    } catch {}
  }

  const loadProducts = async () => {
    try {
      const res = await productsAPI.getAll()
      setProducts(res.data)
    } catch {}
  }

  const openCreate = () => {
    setOrderForm({ customer_id: '', items: [{ ...EMPTY_ITEM }] })
    setFormErrors({})
    setShowCreate(true)
  }

  const openDetails = (order) => {
    setSelectedOrder(order)
    setShowDetails(true)
  }

  const addItem = () =>
    setOrderForm((f) => ({ ...f, items: [...f.items, { ...EMPTY_ITEM }] }))

  const removeItem = (idx) =>
    setOrderForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== idx) }))

  const updateItem = (idx, field, value) =>
    setOrderForm((f) => ({
      ...f,
      items: f.items.map((item, i) => (i === idx ? { ...item, [field]: value } : item)),
    }))

  const computedTotal = orderForm.items.reduce((sum, item) => {
    const p = products.find((p) => p.id === parseInt(item.product_id))
    if (!p || !item.quantity || item.quantity <= 0) return sum
    return sum + p.price * Number(item.quantity)
  }, 0)

  const validateOrder = () => {
    const e = {}
    if (!orderForm.customer_id) e.customer_id = 'Please select a customer'
    const itemErrors = orderForm.items.map((item, idx) => {
      if (!item.product_id) return `Item ${idx + 1}: select a product`
      if (!item.quantity || item.quantity <= 0) return `Item ${idx + 1}: quantity must be ≥ 1`
      return null
    }).filter(Boolean)
    if (itemErrors.length) e.items = itemErrors
    return e
  }

  const handleCreateOrder = async (e) => {
    e.preventDefault()
    const errs = validateOrder()
    if (Object.keys(errs).length) { setFormErrors(errs); return }

    setSubmitting(true)
    try {
      await ordersAPI.create({
        customer_id: parseInt(orderForm.customer_id),
        items: orderForm.items.map((item) => ({
          product_id: parseInt(item.product_id),
          quantity: parseInt(item.quantity),
        })),
      })
      notify('Order created successfully')
      setShowCreate(false)
      loadOrders()
      loadProducts()
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to create order', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (order) => {
    if (!window.confirm(`Cancel order #${order.id}? Stock will be restored.`)) return
    try {
      await ordersAPI.delete(order.id)
      notify('Order cancelled and stock restored')
      loadOrders()
      loadProducts()
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to cancel order', 'error')
    }
  }

  const statusBadge = (status) => {
    const map = { pending: 'badge-warning', completed: 'badge-success', cancelled: 'badge-danger' }
    return <span className={`badge ${map[status] || 'badge-default'}`}>{status}</span>
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Orders</h1>
          <p className="page-subtitle">Create and manage customer orders</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <Plus size={16} /> Create Order
        </button>
      </div>

      {notification && (
        <div className={`alert alert-${notification.type}`}>{notification.message}</div>
      )}

      <div className="card">
        {loading ? (
          <div className="loading-state">Loading orders...</div>
        ) : orders.length === 0 ? (
          <div className="empty-state">
            <ShoppingCart size={48} />
            <h3>No orders yet</h3>
            <p>Create your first order to get started</p>
            <button className="btn btn-primary" onClick={openCreate}><Plus size={15} /> Create Order</button>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total</th>
                <th>Status</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td><strong>#{o.id}</strong></td>
                  <td>{o.customer?.full_name || '—'}</td>
                  <td>{o.items.length} item{o.items.length !== 1 ? 's' : ''}</td>
                  <td><strong>${o.total_amount.toFixed(2)}</strong></td>
                  <td>{statusBadge(o.status)}</td>
                  <td>{new Date(o.created_at).toLocaleDateString()}</td>
                  <td>
                    <div className="action-buttons">
                      <button className="btn btn-sm btn-secondary" onClick={() => openDetails(o)} title="View details">
                        <Eye size={14} />
                      </button>
                      <button className="btn btn-sm btn-danger" onClick={() => handleDelete(o)} title="Cancel order">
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

      {/* Create Order Modal */}
      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Create New Order" size="large">
        <form onSubmit={handleCreateOrder}>
          <div className="form-group">
            <label>Customer *</label>
            <select
              className={`form-control${formErrors.customer_id ? ' is-invalid' : ''}`}
              value={orderForm.customer_id}
              onChange={(e) => setOrderForm((f) => ({ ...f, customer_id: e.target.value }))}
            >
              <option value="">— Select a customer —</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.full_name} ({c.email})</option>
              ))}
            </select>
            {formErrors.customer_id && <span className="error-text">{formErrors.customer_id}</span>}
          </div>

          <div className="order-items-section">
            <div className="order-items-header">
              <span>Order Items *</span>
              <button type="button" className="btn btn-sm btn-secondary" onClick={addItem}>
                <Plus size={13} /> Add Item
              </button>
            </div>

            {orderForm.items.map((item, idx) => (
              <div className="order-item-row" key={idx}>
                <select
                  className="form-control"
                  value={item.product_id}
                  onChange={(e) => updateItem(idx, 'product_id', e.target.value)}
                >
                  <option value="">— Select product —</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id} disabled={p.quantity === 0}>
                      {p.name} — ${p.price.toFixed(2)} (qty: {p.quantity})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  className="form-control"
                  min="1"
                  value={item.quantity}
                  onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                  placeholder="Qty"
                />
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => removeItem(idx)}
                  disabled={orderForm.items.length === 1}
                  title="Remove item"
                >
                  <X size={16} />
                </button>
              </div>
            ))}

            {formErrors.items && formErrors.items.map((err, i) => (
              <span key={i} className="error-text">{err}</span>
            ))}
          </div>

          <div className="order-total">
            <span>Estimated Total</span>
            <strong>${computedTotal.toFixed(2)}</strong>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Order'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Order Details Modal */}
      <Modal isOpen={showDetails} onClose={() => setShowDetails(false)} title={`Order #${selectedOrder?.id} Details`} size="large">
        {selectedOrder && (
          <>
            <div className="order-meta">
              <div className="order-meta-item">
                <label>Customer</label>
                <span>{selectedOrder.customer?.full_name || '—'}</span>
              </div>
              <div className="order-meta-item">
                <label>Email</label>
                <span>{selectedOrder.customer?.email || '—'}</span>
              </div>
              <div className="order-meta-item">
                <label>Status</label>
                <span>{statusBadge(selectedOrder.status)}</span>
              </div>
              <div className="order-meta-item">
                <label>Date</label>
                <span>{new Date(selectedOrder.created_at).toLocaleString()}</span>
              </div>
            </div>

            <table className="details-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Unit Price</th>
                  <th>Quantity</th>
                  <th>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {selectedOrder.items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.product?.name || `Product #${item.product_id}`}</td>
                    <td><span className="sku">{item.product?.sku || '—'}</span></td>
                    <td>${item.unit_price.toFixed(2)}</td>
                    <td>{item.quantity}</td>
                    <td>${(item.unit_price * item.quantity).toFixed(2)}</td>
                  </tr>
                ))}
                <tr className="details-total-row">
                  <td colSpan={4} style={{ textAlign: 'right' }}>Total</td>
                  <td>${selectedOrder.total_amount.toFixed(2)}</td>
                </tr>
              </tbody>
            </table>
          </>
        )}
      </Modal>
    </div>
  )
}

export default Orders
