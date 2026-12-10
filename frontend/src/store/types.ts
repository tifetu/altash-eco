export type ProductMediaItem = {
    id?: number
    type: 'image' | 'video'
    url: string
}

export type Product = {
    id: number
    name: string
    slug: string
    description: string
    category: string
    brand: string
    material: string
    price: number
    comparePrice: number | null
    stock: number
    imageUrl: string
    media?: ProductMediaItem[]
    badge: string | null
    featured: boolean
    averageRating?: number
    reviewCount?: number
}

export type PaginationInfo = {
    page: number
    limit: number
    total: number
    totalPages: number
}

export type Review = {
    id: number
    productId: number
    userId: number
    rating: number
    comment: string
    createdAt: string
    authorName: string
}

export type User = {
    id: number
    first_name: string
    last_name: string
    email: string
    phone: string
    role: string
    status: string
}

export type CartItem = Product & { quantity: number }

export type OrderItem = {
    id: number
    orderId: number
    productId: number
    productName: string
    unitPrice: number
    quantity: number
    lineTotal: number
}

export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'

export type Order = {
    id: number
    orderNumber: string
    userId: number
    status: OrderStatus
    totalAmount: number
    shippingName: string
    shippingPhone: string
    shippingAddress: string
    shippingCity: string
    notes: string | null
    createdAt: string
    items: OrderItem[]
}

export type CreateOrderPayload = {
    shippingName: string
    shippingPhone: string
    shippingAddress: string
    shippingCity: string
    notes?: string
    items: Array<{ productId: number; quantity: number }>
}

export type Address = {
    id: number
    userId: number
    label: string
    fullName: string
    phone: string
    street: string
    city: string
    isDefault: boolean
}

export type AddressPayload = {
    label: string
    fullName: string
    phone: string
    street: string
    city: string
    isDefault?: boolean
}
