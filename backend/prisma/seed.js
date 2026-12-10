import "dotenv/config";
import { randomBytes, scrypt as scryptCallback } from "node:crypto";
import { promisify } from "node:util";
import { prisma } from "../src/config/prisma.js";

const scrypt = promisify(scryptCallback);

const products = [
  {
    name: "Lumen Table Lamp",
    slug: "lumen-table-lamp",
    description:
      "A warm, dimmable table light with an understated brushed-metal stem.",
    category: "Lighting",
    brand: "Noma",
    material: "Metal",
    price: 129,
    comparePrice: 159,
    stock: 18,
    imageUrl:
      "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=85",
    badge: "Bestseller",
    featured: true,
  },
  {
    name: "Arc Lounge Chair",
    slug: "arc-lounge-chair",
    description: "A low-profile lounge chair shaped for long reading sessions.",
    category: "Furniture",
    brand: "Forma",
    material: "Wool",
    price: 540,
    comparePrice: 620,
    stock: 7,
    imageUrl:
      "https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=900&q=85",
    badge: "New",
    featured: true,
  },
  {
    name: "Mori Ceramic Vase",
    slug: "mori-ceramic-vase",
    description:
      "Hand-finished stoneware vase with a soft sculptural silhouette.",
    category: "Decor",
    brand: "Mori",
    material: "Ceramic",
    price: 74,
    stock: 24,
    imageUrl:
      "https://images.unsplash.com/photo-1618220179428-22790b461013?auto=format&fit=crop&w=900&q=85",
    featured: false,
  },
  {
    name: "Field Wool Throw",
    slug: "field-wool-throw",
    description: "A dense woven wool throw with a subtle herringbone pattern.",
    category: "Textiles",
    brand: "Field",
    material: "Wool",
    price: 118,
    comparePrice: 145,
    stock: 12,
    imageUrl:
      "https://images.unsplash.com/photo-1583845112203-29329902332e?auto=format&fit=crop&w=900&q=85",
    badge: "Limited",
    featured: true,
  },
  {
    name: "Cove Side Table",
    slug: "cove-side-table",
    description:
      "Solid oak side table with a compact footprint and floating top.",
    category: "Furniture",
    brand: "Hearth",
    material: "Oak",
    price: 286,
    stock: 9,
    imageUrl:
      "https://images.unsplash.com/photo-1532372320572-cda25653a26d?auto=format&fit=crop&w=900&q=85",
    featured: false,
  },
  {
    name: "Stoneware Serve Set",
    slug: "stoneware-serve-set",
    description: "Four-piece glazed stoneware set for relaxed everyday dining.",
    category: "Dining",
    brand: "Kinto",
    material: "Stoneware",
    price: 96,
    stock: 31,
    imageUrl:
      "https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=900&q=85",
    badge: "Made to last",
    featured: true,
  },
  {
    name: "Vale Floor Mirror",
    slug: "vale-floor-mirror",
    description:
      "Full-length mirror with a slim walnut frame and gently rounded corners.",
    category: "Decor",
    brand: "Vale",
    material: "Walnut",
    price: 349,
    comparePrice: 399,
    stock: 5,
    imageUrl:
      "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=900&q=85",
    featured: false,
  },
  {
    name: "Mono Desk Tray",
    slug: "mono-desk-tray",
    description:
      "A compact leather and aluminum tray for the objects you keep close.",
    category: "Workspace",
    brand: "Mono",
    material: "Leather",
    price: 68,
    stock: 40,
    imageUrl:
      "https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=900&q=85",
    featured: false,
  },
];

for (const product of products) {
  await prisma.product.upsert({
    where: { slug: product.slug },
    update: product,
    create: product,
  });
}

console.log(`Seeded ${products.length} products`);

const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const adminPassword = process.env.ADMIN_PASSWORD;

if (adminEmail && adminPassword) {
  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail },
  });

  if (!existingAdmin) {
    if (adminPassword.length < 12) {
      throw new Error("ADMIN_PASSWORD must be at least 12 characters long");
    }

    const salt = randomBytes(16).toString("hex");
    const passwordHash = await scrypt(adminPassword, salt, 64);

    await prisma.user.create({
      data: {
        firstName: process.env.ADMIN_FIRST_NAME?.trim() || "Store",
        lastName: process.env.ADMIN_LAST_NAME?.trim() || "Admin",
        email: adminEmail,
        password: `scrypt:${salt}:${passwordHash.toString("hex")}`,
        role: "admin",
        status: "active",
      },
    });
    console.log(`Seeded admin ${adminEmail}`);
  } else if (existingAdmin.role !== "admin") {
    await prisma.user.update({
      where: { id: existingAdmin.id },
      data: { role: "admin", status: "active" },
    });
    console.log(`Promoted ${adminEmail} to admin`);
  } else {
    console.log(`Admin ${adminEmail} already exists`);
  }
} else {
  console.log(
    "Admin seed skipped: set ADMIN_EMAIL and ADMIN_PASSWORD to bootstrap an admin",
  );
}

await prisma.$disconnect();
