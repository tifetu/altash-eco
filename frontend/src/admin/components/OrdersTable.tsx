import type { AdminOrder, OrderStatus } from '../types'

type Props = {
    orders: AdminOrder[]
    updateStatus: (id: number, status: OrderStatus) => Promise<void>
}

const statuses: OrderStatus[] = ['pending', 'processing', 'shipped', 'delivered', 'cancelled']

export default function OrdersTable({ orders, updateStatus }: Props) {
    if (!orders.length) {
        return <p className="admin-empty">No customer orders yet.</p>
    }

    return (
        <div className="admin-table-wrap">
            <table className="admin-table">
                <thead>
                    <tr>
                        <th>Order</th>
                        <th>Customer</th>
                        <th>Items</th>
                        <th>Total</th>
                        <th>Destination</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    {orders.map((order) => (
                        <tr key={order.id}>
                            <td>
                                <strong>{order.orderNumber}</strong>
                                <br />
                                <small>{new Date(order.createdAt).toLocaleDateString()}</small>
                            </td>
                            <td>
                                {order.shippingName}
                                <br />
                                <small>{order.user?.email ?? order.shippingPhone}</small>
                            </td>
                            <td>
                                {order.items.map((item) => (
                                    <div key={item.id}>
                                        {item.quantity} × {item.productName}
                                    </div>
                                ))}
                            </td>
                            <td><strong>${order.totalAmount.toFixed(2)}</strong></td>
                            <td>
                                {order.shippingAddress}
                                <br />
                                <small>{order.shippingCity}</small>
                            </td>
                            <td>
                                <select
                                    className="order-status-select"
                                    value={order.status}
                                    aria-label={`Status for ${order.orderNumber}`}
                                    onChange={(event) => updateStatus(order.id, event.target.value as OrderStatus)}
                                >
                                    {statuses.map((status) => (
                                        <option key={status} value={status}>{status}</option>
                                    ))}
                                </select>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}
