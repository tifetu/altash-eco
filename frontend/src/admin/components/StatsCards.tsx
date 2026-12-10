import { Boxes, DollarSign, Layers3, PackageSearch, ShoppingBag, Users } from 'lucide-react'
import type { DashboardStats } from '../types'

export default function StatsCards({ stats }: { stats: DashboardStats }) {
    const cards = [
        { label: 'Products', value: stats.productCount, icon: PackageSearch, tone: 'green' },
        { label: 'Customers', value: stats.userCount, icon: Users, tone: 'blue' },
        { label: 'Orders', value: stats.orderCount, icon: ShoppingBag, tone: 'green' },
        { label: 'Revenue', value: `$${stats.revenue.toFixed(2)}`, icon: DollarSign, tone: 'gold' },
        { label: 'Inventory units', value: stats.unitCount, icon: Boxes, tone: 'gold' },
        { label: 'Low stock', value: stats.lowStockCount, icon: Layers3, tone: 'red' }
    ]

    return (
        <section className="stat-grid">
            {cards.map(({ label, value, icon: Icon, tone }) => (
                <article className="stat-card" key={label}>
                    <div className={`stat-icon ${tone}`}>
                        <Icon size={20} />
                    </div>
                    <div>
                        <p>{label}</p>
                        <strong>{value}</strong>
                    </div>
                </article>
            ))}
        </section>
    )
}
