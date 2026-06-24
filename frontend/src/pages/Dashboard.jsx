import { useState, useEffect } from 'react'
import { Package, Users, ShoppingCart, AlertTriangle, RefreshCw } from 'lucide-react'
import { dashboardAPI } from '../api'

function Dashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => { fetchStats() }, [])

  const fetchStats = async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await dashboardAPI.getStats()
      setStats(res.data)
    } catch {
      setError('Failed to load dashboard data. Make sure the backend is running.')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="page">
        <div className="loading-state">Loading dashboard...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="page">
        <div className="alert alert-error">{error}</div>
        <button className="btn btn-secondary" onClick={fetchStats}>
          <RefreshCw size={15} /> Retry
        </button>
      </div>
    )
  }

  const statCards = [
    { label: 'Total Products',  value: stats.total_products,  icon: Package,       colorClass: 'stat-icon-blue'   },
    { label: 'Total Customers', value: stats.total_customers, icon: Users,          colorClass: 'stat-icon-green'  },
    { label: 'Total Orders',    value: stats.total_orders,    icon: ShoppingCart,   colorClass: 'stat-icon-purple' },
    { label: 'Low Stock Items', value: stats.low_stock_products.length, icon: AlertTriangle, colorClass: 'stat-icon-orange' },
  ]

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="page-subtitle">Overview of your inventory and operations</p>
        </div>
        <button className="btn btn-secondary" onClick={fetchStats}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      <div className="stats-grid">
        {statCards.map(({ label, value, icon: Icon, colorClass }) => (
          <div className="stat-card" key={label}>
            <div className={`stat-icon ${colorClass}`}>
              <Icon size={22} />
            </div>
            <div className="stat-info">
              <span className="stat-value">{value}</span>
              <span className="stat-label">{label}</span>
            </div>
          </div>
        ))}
      </div>

      {stats.low_stock_products.length > 0 ? (
        <div className="card">
          <div className="card-header">
            <h2>Low Stock Products</h2>
            <span className="badge badge-warning">{stats.low_stock_products.length} item{stats.low_stock_products.length !== 1 ? 's' : ''}</span>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>Product Name</th>
                <th>SKU</th>
                <th>Price</th>
                <th>Qty Remaining</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {stats.low_stock_products.map((p) => (
                <tr key={p.id}>
                  <td><strong>{p.name}</strong></td>
                  <td><span className="sku">{p.sku}</span></td>
                  <td>${p.price.toFixed(2)}</td>
                  <td>{p.quantity}</td>
                  <td>
                    <span className={`badge ${p.quantity === 0 ? 'badge-danger' : 'badge-warning'}`}>
                      {p.quantity === 0 ? 'Out of Stock' : 'Low Stock'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card">
          <div style={{ padding: '32px 24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            <Package size={36} style={{ margin: '0 auto 12px', color: 'var(--success)', display: 'block' }} />
            <p style={{ fontWeight: 500 }}>All products have sufficient stock</p>
          </div>
        </div>
      )}
    </div>
  )
}

export default Dashboard
