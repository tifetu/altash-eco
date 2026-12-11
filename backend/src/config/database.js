import "dotenv/config";
import { Sequelize, DataTypes } from "sequelize";

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    dialect: "mysql",
    logging: false,
    define: {
      underscored: true,
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  },
);

export const Product = sequelize.define(
  "Product",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(160), allowNull: false },
    slug: { type: DataTypes.STRING(180), allowNull: false, unique: true },
    description: { type: DataTypes.TEXT, allowNull: false },
    category: { type: DataTypes.STRING(80), allowNull: false },
    brand: { type: DataTypes.STRING(80), allowNull: false },
    material: { type: DataTypes.STRING(80), allowNull: false, defaultValue: "Mixed" },
    price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    comparePrice: { type: DataTypes.DECIMAL(10, 2), field: "compare_price" },
    stock: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    imageUrl: { type: DataTypes.STRING(500), allowNull: false, field: "image_url" },
    badge: { type: DataTypes.STRING(40) },
    featured: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    createdAt: { type: DataTypes.DATE, field: "created_at" },
    updatedAt: { type: DataTypes.DATE, field: "updated_at" },
  },
  { tableName: "products" },
);

export const ProductMedia = sequelize.define(
  "ProductMedia",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    productId: { type: DataTypes.INTEGER, allowNull: false, field: "product_id" },
    type: { type: DataTypes.STRING(20), allowNull: false, defaultValue: "image" },
    url: { type: DataTypes.STRING(500), allowNull: false },
    sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: "sort_order" },
    createdAt: { type: DataTypes.DATE, field: "created_at" },
    updatedAt: { type: DataTypes.DATE, field: "updated_at" },
  },
  { tableName: "product_media" },
);

export const User = sequelize.define(
  "User",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    firstName: { type: DataTypes.STRING(100), allowNull: false, field: "first_name" },
    lastName: { type: DataTypes.STRING(100), allowNull: false, field: "last_name" },
    email: { type: DataTypes.STRING(255), allowNull: false, unique: true },
    phone: { type: DataTypes.STRING(20) },
    password: { type: DataTypes.STRING(255), allowNull: false },
    emailVerified: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: "email_verified" },
    verificationTokenHash: { type: DataTypes.STRING(64), field: "verification_token_hash" },
    verificationExpires: { type: DataTypes.DATE, field: "verification_expires" },
    resetTokenHash: { type: DataTypes.STRING(64), field: "reset_token_hash" },
    resetExpires: { type: DataTypes.DATE, field: "reset_expires" },
    failedLoginAttempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: "failed_login_attempts" },
    lockedUntil: { type: DataTypes.DATE, field: "locked_until" },
    role: { type: DataTypes.STRING(30), allowNull: false, defaultValue: "customer" },
    status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: "active" },
    createdAt: { type: DataTypes.DATE, field: "created_at" },
    updatedAt: { type: DataTypes.DATE, field: "updated_at" },
  },
  { tableName: "users" },
);

export const Address = sequelize.define(
  "Address",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    userId: { type: DataTypes.INTEGER, allowNull: false, field: "user_id" },
    label: { type: DataTypes.STRING(60), allowNull: false, defaultValue: "Home" },
    fullName: { type: DataTypes.STRING(160), allowNull: false, field: "full_name" },
    phone: { type: DataTypes.STRING(30), allowNull: false },
    street: { type: DataTypes.STRING(255), allowNull: false },
    city: { type: DataTypes.STRING(100), allowNull: false },
    isDefault: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: "is_default" },
    createdAt: { type: DataTypes.DATE, field: "created_at" },
    updatedAt: { type: DataTypes.DATE, field: "updated_at" },
  },
  { tableName: "addresses" },
);

export const Order = sequelize.define(
  "Order",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    orderNumber: { type: DataTypes.STRING(40), allowNull: false, unique: true, field: "order_number" },
    userId: { type: DataTypes.INTEGER, allowNull: false, field: "user_id" },
    status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: "pending" },
    totalAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: false, field: "total_amount" },
    shippingName: { type: DataTypes.STRING(160), allowNull: false, field: "shipping_name" },
    shippingPhone: { type: DataTypes.STRING(30), allowNull: false, field: "shipping_phone" },
    shippingAddress: { type: DataTypes.STRING(255), allowNull: false, field: "shipping_address" },
    shippingCity: { type: DataTypes.STRING(100), allowNull: false, field: "shipping_city" },
    notes: { type: DataTypes.TEXT },
    createdAt: { type: DataTypes.DATE, field: "created_at" },
    updatedAt: { type: DataTypes.DATE, field: "updated_at" },
  },
  { tableName: "orders" },
);

export const OrderItem = sequelize.define(
  "OrderItem",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    orderId: { type: DataTypes.INTEGER, allowNull: false, field: "order_id" },
    productId: { type: DataTypes.INTEGER, allowNull: false, field: "product_id" },
    productName: { type: DataTypes.STRING(160), allowNull: false, field: "product_name" },
    unitPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false, field: "unit_price" },
    quantity: { type: DataTypes.INTEGER, allowNull: false },
    lineTotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false, field: "line_total" },
  },
  { tableName: "order_items", timestamps: false },
);

export const Review = sequelize.define(
  "Review",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    productId: { type: DataTypes.INTEGER, allowNull: false, field: "product_id" },
    userId: { type: DataTypes.INTEGER, allowNull: false, field: "user_id" },
    rating: { type: DataTypes.INTEGER, allowNull: false },
    comment: { type: DataTypes.TEXT, allowNull: false },
    createdAt: { type: DataTypes.DATE, field: "created_at" },
    updatedAt: { type: DataTypes.DATE, field: "updated_at" },
  },
  { tableName: "reviews" },
);

export const Category = sequelize.define(
  "Category",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(80), allowNull: false, unique: true },
    slug: { type: DataTypes.STRING(100), allowNull: false, unique: true },
    description: { type: DataTypes.TEXT },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: "is_active" },
    createdAt: { type: DataTypes.DATE, field: "created_at" },
    updatedAt: { type: DataTypes.DATE, field: "updated_at" },
  },
  { tableName: "categories" },
);

Product.hasMany(ProductMedia, { foreignKey: "productId", as: "media" });
ProductMedia.belongsTo(Product, { foreignKey: "productId", as: "product" });
Product.hasMany(Review, { foreignKey: "productId", as: "reviews" });
Review.belongsTo(Product, { foreignKey: "productId", as: "product" });
User.hasMany(Address, { foreignKey: "userId", as: "addresses" });
Address.belongsTo(User, { foreignKey: "userId", as: "user" });
User.hasMany(Order, { foreignKey: "userId", as: "orders" });
Order.belongsTo(User, { foreignKey: "userId", as: "user" });
Order.hasMany(OrderItem, { foreignKey: "orderId", as: "items" });
OrderItem.belongsTo(Order, { foreignKey: "orderId", as: "order" });
Product.hasMany(OrderItem, { foreignKey: "productId", as: "orderItems" });
OrderItem.belongsTo(Product, { foreignKey: "productId", as: "product" });
User.hasMany(Review, { foreignKey: "userId", as: "reviews" });
Review.belongsTo(User, { foreignKey: "userId", as: "user" });

export { sequelize };
