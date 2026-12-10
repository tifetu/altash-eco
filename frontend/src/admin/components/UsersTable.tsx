import type { AdminUser } from '../types'

type Props = {
    users: AdminUser[]
    updateUser: (id: number, payload: { role?: 'customer' | 'admin'; status?: 'active' | 'suspended' }) => Promise<void>
}

export default function UsersTable({ users, updateUser }: Props) {
    if (!users.length) {
        return <p className="admin-empty">No users found.</p>
    }

    return (
        <div className="admin-table-wrap">
            <table className="admin-table">
                <thead>
                    <tr>
                        <th>User</th>
                        <th>Phone</th>
                        <th>Orders</th>
                        <th>Joined</th>
                        <th>Role</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    {users.map((user) => (
                        <tr key={user.id}>
                            <td>
                                <strong>{user.firstName} {user.lastName}</strong>
                                <br />
                                <small>{user.email}</small>
                            </td>
                            <td>{user.phone || '—'}</td>
                            <td>{user.orderCount}</td>
                            <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                            <td>
                                <select
                                    className="order-status-select"
                                    value={user.role}
                                    aria-label={`Role for ${user.email}`}
                                    onChange={(e) => updateUser(user.id, { role: e.target.value as 'customer' | 'admin' })}
                                >
                                    <option value="customer">customer</option>
                                    <option value="admin">admin</option>
                                </select>
                            </td>
                            <td>
                                <select
                                    className={`order-status-select ${user.status === 'suspended' ? 'status-suspended-select' : ''}`}
                                    value={user.status}
                                    aria-label={`Status for ${user.email}`}
                                    onChange={(e) => updateUser(user.id, { status: e.target.value as 'active' | 'suspended' })}
                                >
                                    <option value="active">active</option>
                                    <option value="suspended">suspended</option>
                                </select>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}
