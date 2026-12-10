import { useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { motion } from 'motion/react'
import '../AmazonStore.css'
import StoreHeader from './components/StoreHeader'
import DealsSection from './components/DealsSection'
import CatalogSection from './components/CatalogSection'
import CartDrawer from './components/CartDrawer'
import AccountModal from './components/AccountModal'
import OrdersModal from './components/OrdersModal'
import ProductDetailModal from './components/ProductDetailModal'
import { api } from './api'
import type { Product } from './types'
import { useStore } from './useStore'

export default function AmazonStore() {
    const store = useStore()
    const { slug } = useParams<{ slug?: string }>()
    const navigate = useNavigate()

    const { products, setSelectedProduct } = store

    useEffect(() => {
        if (!slug) return
        const match = products.find((item) => item.slug === slug)
        if (match) {
            setSelectedProduct(match)
            return
        }
        api.productBySlug(slug).then((product) => {
            if (product) setSelectedProduct(product)
        }).catch(() => {})
    }, [slug, products, setSelectedProduct])

    const handleOpenProduct = (product: Product) => {
        setSelectedProduct(product)
        navigate(`/products/${encodeURIComponent(product.slug)}`)
    }

    const handleCloseProduct = () => {
        store.setSelectedProduct(null)
        if (slug) navigate('/')
    }

    return <div className="amazon-store">
        <StoreHeader
            user={store.user}
            cartCount={store.cartCount}
            category={store.category}
            search={store.search}
            setSearch={store.setSearch}
            setSubmittedSearch={store.setSubmittedSearch}
            setCategory={store.setCategory}
            setDealsOnly={store.setDealsOnly}
            openCart={() => store.setCartOpen(true)}
            openAccount={() => store.setAccountOpen(true)}
            openOrders={() => store.setOrdersOpen(true)}
            resetStore={store.resetStore}
        />

        <main>
            <section className="commerce-hero">
                <motion.div
                    className="hero-copy"
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, ease: 'easeOut' }}
                >
                    <span className="deal-kicker">Home refresh</span>
                    <h1>Everything that makes a room feel like yours</h1>
                    <p>Save up to 30% on handpicked furniture and decor.</p>
                    <button type="button" onClick={() => document.querySelector('#catalog')?.scrollIntoView({ behavior: 'smooth' })}>Shop home offers</button>
                </motion.div>
                <img src="https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1400&q=88" alt="Modern living room with furniture" />
            </section>

            <DealsSection
                products={store.products}
                openProduct={handleOpenProduct}
                seeAllDeals={() => {
                    store.setDealsOnly(true)
                    store.setCategory('All')
                    document.querySelector('#catalog')?.scrollIntoView({ behavior: 'smooth' })
                }}
            />
            <CatalogSection
                products={store.visibleProducts}
                pagination={store.pagination}
                setPage={store.setPage}
                category={store.category}
                submittedSearch={store.submittedSearch}
                sortBy={store.sortBy}
                inStockOnly={store.inStockOnly}
                dealsOnly={store.dealsOnly}
                setCategory={store.setCategory}
                setSortBy={store.setSortBy}
                setInStockOnly={store.setInStockOnly}
                setDealsOnly={store.setDealsOnly}
                addToCart={store.addToCart}
                openProduct={handleOpenProduct}
            />
        </main>

        <CartDrawer
            open={store.cartOpen}
            items={store.cart}
            count={store.cartCount}
            subtotal={store.subtotal}
            user={store.user}
            close={() => store.setCartOpen(false)}
            changeQuantity={store.changeQuantity}
            clearCart={store.clearCart}
            refreshProducts={store.refreshProducts}
            openAccount={() => store.setAccountOpen(true)}
        />
        <AccountModal
            open={store.accountOpen}
            user={store.user}
            setUser={store.setUser}
            close={() => store.setAccountOpen(false)}
        />
        <OrdersModal
            open={store.ordersOpen}
            user={store.user}
            orders={store.orders}
            close={() => store.setOrdersOpen(false)}
            openAccount={() => store.setAccountOpen(true)}
            cancelOrder={store.cancelOrder}
        />
        <ProductDetailModal
            product={store.selectedProduct}
            user={store.user}
            close={handleCloseProduct}
            addToCart={store.addToCart}
            openAccount={() => store.setAccountOpen(true)}
            refreshProducts={store.refreshProducts}
        />

        <footer className="store-footer">
            <div className="store-footer-inner">
                <div>
                    <p className="store-footer-brand">ALTASH</p>
                    <p className="store-footer-copy">Modern home furniture, lighting, and decor curated for everyday living.</p>
                </div>
                <div className="store-footer-links">
                    <button type="button" onClick={() => { store.resetStore(); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Shop All</button>
                    <button type="button" onClick={() => store.setOrdersOpen(true)}>Your Orders</button>
                    <button type="button" onClick={() => store.setAccountOpen(true)}>Account</button>
                    <Link to="/admin">Admin Portal</Link>
                </div>
            </div>
            <p className="store-footer-meta">© {new Date().getFullYear()} ALTASH Tech. All rights reserved.</p>
        </footer>
    </div>
}
