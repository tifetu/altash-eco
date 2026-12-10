import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Plus, Search } from 'lucide-react'
import './AdminDashboard.css'
import Sidebar from './components/Sidebar'
import type { AdminTab } from './components/Sidebar'
import StatsCards from './components/StatsCards'
import ProductTable from './components/ProductTable'
import ProductForm from './components/ProductForm'
import OrdersTable from './components/OrdersTable'
import UsersTable from './components/UsersTable'
import { ApiError, adminApi } from './api'
import type { AdminOrder, AdminProduct, AdminUser, DashboardStats, OrderStatus } from './types'

const emptyStats: DashboardStats = {
    productCount: 0,
    userCount: 0,
    lowStockCount: 0,
    unitCount: 0,
    orderCount: 0,
    revenue: 0,
    categoryRows: []
}

export default function AdminDashboard() {
    const [active, setActive] = useState<AdminTab>('Overview')
    const [stats, setStats] = useState<DashboardStats>(emptyStats)
    const [products, setProducts] = useState<AdminProduct[]>([])
    const [orders, setOrders] = useState<AdminOrder[]>([])
    const [users, setUsers] = useState<AdminUser[]>([])
    const [search, setSearch] = useState('')
    const [editing, setEditing] = useState<AdminProduct | null>(null)
    const [formOpen, setFormOpen] = useState(false)
    const [error, setError] = useState('')
    const [needsAuth, setNeedsAuth] = useState(false)
    const [loginError, setLoginError] = useState('')
    const [loggingIn, setLoggingIn] = useState(false)

    const load = useCallback(async () => {
        try {
            const [dashboard, catalog, orderList, userList] = await Promise.all([
                adminApi.dashboard(),
                adminApi.products(),
                adminApi.orders(),
                adminApi.users()
            ])
            setStats(dashboard.stats)
            setProducts(catalog.products)
            setOrders(orderList.orders)
            setUsers(userList.users)
            setError('')
            setNeedsAuth(false)
        } catch (requestError) {
            if (requestError instanceof ApiError && (requestError.status === 401 || requestError.status === 403)) {
                setNeedsAuth(true)
            }
            setError(requestError instanceof Error ? requestError.message : 'Unable to load admin data')
        }
    }, [])

    useEffect(() => {
        let cancelled = false
        Promise.all([
            adminApi.dashboard(),
            adminApi.products(),
            adminApi.orders(),
            adminApi.users()
        ])
            .then(([dashboard, catalog, orderList, userList]) => {
                if (cancelled) return
                setStats(dashboard.stats)
                setProducts(catalog.products)
                setOrders(orderList.orders)
                setUsers(userList.users)
                setError('')
                setNeedsAuth(false)
            })
            .catch((requestError) => {
                if (cancelled) return
                if (requestError instanceof ApiError && (requestError.status === 401 || requestError.status === 403)) {
                    setNeedsAuth(true)
                }
                setError(requestError instanceof Error ? requestError.message : 'Unable to load admin data')
            })
        return () => {
            cancelled = true
        }
    }, [])

    const submitAdminLogin = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        setLoginError('')
        setLoggingIn(true)
        const form = new FormData(event.currentTarget)
        try {
            const user = await adminApi.login(String(form.get('email') ?? ''), String(form.get('password') ?? ''))
            if (user?.role !== 'admin') {
                setLoginError('This account does not have admin privileges.')
                return
            }
            await load()
        } catch (requestError) {
            setLoginError(requestError instanceof Error ? requestError.message : 'Sign in failed')
        } finally {
            setLoggingIn(false)
        }
    }

    const openCreate = () => { setEditing(null); setFormOpen(true) }
    const openEdit = (product: AdminProduct) => { setEditing(product); setFormOpen(true) }

    const saveProduct = async (payload: Record<string, unknown>) => {
        if (editing) await adminApi.updateProduct(editing.id, payload)
        else await adminApi.createProduct(payload)
        await load()
    }

    const deleteProduct = async (id: number) => {
        if (!window.confirm('Delete this product?')) return
        await adminApi.deleteProduct(id)
        await load()
    }

    const updateOrderStatus = async (id: number, status: OrderStatus) => {
        await adminApi.updateOrderStatus(id, status)
        await load()
    }

    const updateUser = async (id: number, payload: { role?: 'customer' | 'admin'; status?: 'active' | 'suspended' }) => {
        try {
            await adminApi.updateUser(id, payload)
            await load()
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : 'Unable to update user')
        }
    }

    if (needsAuth) {
        return (
            <div className="admin-login-shell">
                <section className="admin-login-card">
                    <p>ALTASH Workspace</p>
                    <h1>Admin Sign In</h1>
                    <p className="admin-login-note">{error || 'Sign in with an administrator account to continue.'}</p>
                    <form onSubmit={submitAdminLogin}>
                        <label>
                            Email
                            <input name="email" type="email" required />
                        </label>
                        <label>
                            Password
                            <input name="password" type="password" required />
                        </label>
                        {loginError && <p className="admin-error">{loginError}</p>}
                        <button type="submit" className="add-product" disabled={loggingIn}>
                            {loggingIn ? 'Signing in...' : 'Sign in'}
                        </button>
                    </form>
                    <button type="button" className="admin-back-link" onClick={() => window.location.assign('/')}>
                        Return to storefront
                    </button>
                </section>
            </div>
        )
    }

    const baseProducts = active === 'Inventory'
        ? products.filter((product) => product.stock <= 10)
        : products

    const filteredProducts = baseProducts.filter((product) =>
        `${product.name} ${product.brand} ${product.category}`.toLowerCase().includes(search.toLowerCase())
    )

    const filteredOrders = orders.filter((order) =>
        `${order.orderNumber} ${order.shippingName} ${order.shippingCity} ${order.status}`.toLowerCase().includes(search.toLowerCase())
    )

    const filteredUsers = users.filter((user) =>
        `${user.firstName} ${user.lastName} ${user.email} ${user.role} ${user.status}`.toLowerCase().includes(search.toLowerCase())
    )

    return (
        <div className="admin-shell">
            <Sidebar active={active} setActive={setActive} />
            <main className="admin-main">
                <header className="admin-topbar">
                    <div>
                        <p>Workspace</p>
                        <h1>{active}</h1>
                    </div>
                    <button type="button" onClick={() => window.location.assign('/')}>View storefront</button>
                </header>
                {error && <div className="admin-error-banner">{error}</div>}
                <StatsCards stats={stats} />

                {active === 'Overview' && (
                    <section className="admin-overview-grid">
                        <div className="admin-content">
                            <header>
                                <div>
                                    <p>Distribution</p>
                                    <h2>Catalog by category</h2>
                                </div>
                            </header>
                            <ul className="category-breakdown">
                                {stats.categoryRows.map((row) => (
                                    <li key={row.category}>
                                        <span>{row.category}</span>
                                        <strong>{row.count}</strong>
                                    </li>
                                ))}
                            </ul>
                        </div>
                        <div className="admin-content">
                            <header>
                                <div>
                                    <p>Recent activity</p>
                                    <h2>Latest orders</h2>
                                </div>
                                <button type="button" className="add-product" onClick={() => setActive('Orders')}>
                                    Manage orders
                                </button>
                            </header>
                            <OrdersTable orders={orders.slice(0, 5)} updateStatus={updateOrderStatus} />
                        </div>
                    </section>
                )}

                {active !== 'Overview' && (
                    <section className="admin-content">
                        <header>
                            <div>
                                <p>{active === 'Orders' ? 'Fulfillment' : active === 'Users' ? 'Accounts' : 'Catalog management'}</p>
                                <h2>
                                    {active === 'Inventory'
                                        ? 'Low stock inventory (≤ 10)'
                                        : active === 'Orders'
                                            ? 'Customer orders'
                                            : active === 'Users'
                                                ? 'Users & permissions'
                                                : 'Products'}
                                </h2>
                            </div>
                            <div className="admin-tools">
                                <label>
                                    <Search size={16} />
                                    <input
                                        value={search}
                                        onChange={(event) => setSearch(event.target.value)}
                                        placeholder={active === 'Orders' ? 'Search orders' : active === 'Users' ? 'Search users' : 'Search catalog'}
                                    />
                                </label>
                                {(active === 'Products' || active === 'Inventory') && (
                                    <button type="button" className="add-product" onClick={openCreate}>
                                        <Plus size={17} />Add product
                                    </button>
                                )}
                            </div>
                        </header>
                        {active === 'Orders' ? (
                            <OrdersTable orders={filteredOrders} updateStatus={updateOrderStatus} />
                        ) : active === 'Users' ? (
                            <UsersTable users={filteredUsers} updateUser={updateUser} />
                        ) : (
                            <ProductTable products={filteredProducts} editProduct={openEdit} deleteProduct={deleteProduct} />
                        )}
                    </section>
                )}
            </main>
            {formOpen && <ProductForm product={editing} close={() => setFormOpen(false)} save={saveProduct} />}
        </div>
    )
}
