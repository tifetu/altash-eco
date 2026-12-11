import "dotenv/config";
import { randomBytes, scrypt as scryptCallback } from "node:crypto";
import { promisify } from "node:util";
import { sequelize, Category, Product, User } from "./config/database.js";

const scrypt = promisify(scryptCallback);

const products = [
  { name: "Lumen Table Lamp", slug: "lumen-table-lamp", description: "A warm, dimmable table light with an understated brushed-metal stem.", category: "Lighting", brand: "Noma", material: "Metal", price: 129, comparePrice: 159, stock: 18, imageUrl: "/uploads/images/placeholder.svg", badge: "Bestseller", featured: true },
  { name: "Arc Lounge Chair", slug: "arc-lounge-chair", description: "A low-profile lounge chair shaped for long reading sessions.", category: "Furniture", brand: "Forma", material: "Wool", price: 540, comparePrice: 620, stock: 7, imageUrl: "/uploads/images/placeholder.svg", badge: "New", featured: true },
  { name: "Mori Ceramic Vase", slug: "mori-ceramic-vase", description: "Hand-finished stoneware vase with a soft sculptural silhouette.", category: "Decor", brand: "Mori", material: "Ceramic", price: 74, stock: 24, imageUrl: "/uploads/images/placeholder.svg", featured: false },
  { name: "Field Wool Throw", slug: "field-wool-throw", description: "A dense woven wool throw with a subtle herringbone pattern.", category: "Textiles", brand: "Field", material: "Wool", price: 118, comparePrice: 145, stock: 12, imageUrl: "/uploads/images/placeholder.svg", badge: "Limited", featured: true },
  { name: "Cove Side Table", slug: "cove-side-table", description: "Solid oak side table with a compact footprint and floating top.", category: "Furniture", brand: "Hearth", material: "Oak", price: 286, stock: 9, imageUrl: "/uploads/images/placeholder.svg", featured: false },
  { name: "Stoneware Serve Set", slug: "stoneware-serve-set", description: "Four-piece glazed stoneware set for relaxed everyday dining.", category: "Dining", brand: "Kinto", material: "Stoneware", price: 96, stock: 31, imageUrl: "/uploads/images/placeholder.svg", badge: "Made to last", featured: true },
  { name: "Vale Floor Mirror", slug: "vale-floor-mirror", description: "Full-length mirror with a slim walnut frame and gently rounded corners.", category: "Decor", brand: "Vale", material: "Walnut", price: 349, comparePrice: 399, stock: 5, imageUrl: "/uploads/images/placeholder.svg", featured: false },
  { name: "Mono Desk Tray", slug: "mono-desk-tray", description: "A compact leather and aluminum tray for the objects you keep close.", category: "Workspace", brand: "Mono", material: "Leather", price: 68, stock: 40, imageUrl: "/uploads/images/placeholder.svg", featured: false },
];

try {
  for (const categoryName of [...new Set(products.map((product) => product.category))]) {
    const slug = categoryName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    await Category.findOrCreate({
      where: { name: categoryName },
      defaults: { name: categoryName, slug, description: "", isActive: true },
    });
  }

  for (const product of products) {
    await Product.findOrCreate({
      where: { slug: product.slug },
      defaults: product,
    });
  }
  console.log(`Seeded ${products.length} products`);

  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword) {
    console.log("Admin seed skipped: set ADMIN_EMAIL and ADMIN_PASSWORD");
  } else {
    let admin = await User.findOne({ where: { email: adminEmail } });
    if (!admin) {
      if (adminPassword.length < 12) throw new Error("ADMIN_PASSWORD must be at least 12 characters long");
      const salt = randomBytes(16).toString("hex");
      const passwordHash = await scrypt(adminPassword, salt, 64);
      await User.create({
        firstName: process.env.ADMIN_FIRST_NAME?.trim() || "Store",
        lastName: process.env.ADMIN_LAST_NAME?.trim() || "Admin",
        email: adminEmail,
        password: `scrypt:${salt}:${passwordHash.toString("hex")}`,
        role: "admin",
        status: "active",
      });
      console.log(`Seeded admin ${adminEmail}`);
    } else if (admin.role !== "admin") {
      await admin.update({ role: "admin", status: "active" });
      console.log(`Promoted ${adminEmail} to admin`);
    } else {
      console.log(`Admin ${adminEmail} already exists`);
    }
  }
} finally {
  await sequelize.close();
}
