import { Box, LayoutDashboard, LogOut, PackageSearch, ShoppingBag, Users } from 'lucide-react'

export type AdminTab = 'Overview' | 'Products' | 'Inventory' | 'Orders' | 'Users'

type Props = { active: AdminTab; setActive: (value: AdminTab) => void }

export default function Sidebar({ active, setActive }: Props) {
    const items = [
        { label: 'Overview' as const, icon: LayoutDashboard },
        { label: 'Products' as const, icon: PackageSearch },
        { label: 'Inventory' as const, icon: Box },
        { label: 'Orders' as const, icon: ShoppingBag },
        { label: 'Users' as const, icon: Users }
    ]

    return (
        <aside className="admin-sidebar">
            <div className="admin-brand">
                <span>ALTASH</span>
                <small>ADMIN</small>
            </div>
            <nav>
                {items.map(({ label, icon: Icon }) => (
                    <button
                        type="button"
                        key={label}
                        className={active === label ? 'active' : ''}
                        onClick={() => setActive(label)}
                    >
                        <Icon size={18} />
                        {label}
                    </button>
                ))}
            </nav>
            <div className="sidebar-footer">
                <button type="button" onClick={() => window.location.assign('/')}>
                    <LogOut size={18} />Storefront
                </button>
            </div>
        </aside>
    )
}
