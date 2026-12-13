import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import bcrypt from "bcryptjs";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL must be set");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  const password = await bcrypt.hash("Demo123!", 10);
  const admin = await prisma.user.upsert({
    where: { email: "admin@eventrent.com" },
    update: { name: "System Admin", role: "ADMIN", password, isActive: true },
    create: { name: "System Admin", email: "admin@eventrent.com", password, role: "ADMIN" }
  });
  const provider = await prisma.user.upsert({
    where: { email: "supplier@eventrent.com" },
    update: { name: "Chattogram Event Rentals", role: "PROVIDER", password, isActive: true },
    create: {
      name: "Chattogram Event Rentals", email: "supplier@eventrent.com", password,
      role: "PROVIDER", phone: "01700000000", address: "GEC, Chattogram"
    }
  });
  await prisma.user.upsert({
    where: { email: "customer@eventrent.com" },
    update: { name: "Demo Customer", role: "CUSTOMER", password, isActive: true },
    create: {
      name: "Demo Customer", email: "customer@eventrent.com", password,
      role: "CUSTOMER", phone: "01800000000", address: "Panchlaish, Chattogram"
    }
  });

  const categories = [
    ["Sound System", "Speakers, microphones, mixers and audio equipment"],
    ["Lighting", "Stage lighting, LED and decorative lights"],
    ["Stage & Decoration", "Stages, backdrops, flowers and event decoration"],
    ["Furniture", "Chairs, tables, sofas and event furniture"],
    ["Transport", "Event cars, vans and transport services"],
    ["Photography", "Photographers, videographers and photo booths"],
    ["Catering", "Food, drinks and catering services"],
    ["Event Planning", "Professional event planning and coordination"]
  ];
  for (const [name, description] of categories) {
    await prisma.category.upsert({ where: { name }, update: { description, isActive: true }, create: { name, description } });
  }

  const sound = await prisma.category.findUniqueOrThrow({ where: { name: "Sound System" } });
  const lighting = await prisma.category.findUniqueOrThrow({ where: { name: "Lighting" } });
  const decoration = await prisma.category.findUniqueOrThrow({ where: { name: "Stage & Decoration" } });
  const furniture = await prisma.category.findUniqueOrThrow({ where: { name: "Furniture" } });
  const transport = await prisma.category.findUniqueOrThrow({ where: { name: "Transport" } });

  const examples: Record<string, any>[] = [
    { title: "Professional PA Sound System", description: "Pair of powered speakers, mixer, two wireless microphones and full event cabling.", categoryId: sound.id, pricePerDay: 4500, stockQuantity: 3, type: "ITEM" as const, image: "https://images.unsplash.com/photo-1506157786151-b8491531f063?w=1000", brand: "JBL", model: "PA Set", condition: "Excellent" },
    { title: "Stage LED Lighting Package", description: "Moving-head lights, LED par cans and controller for indoor or outdoor stages.", categoryId: lighting.id, pricePerDay: 3200, stockQuantity: 4, type: "ITEM" as const, image: "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=1000", brand: "Generic", model: "LED Pro Kit", condition: "Very good" },
    { title: "Wedding Stage Decoration", description: "Floral backdrop, stage sofa, entrance arch and matching decorative accents.", categoryId: decoration.id, pricePerDay: 12000, stockQuantity: 1, type: "SERVICE" as const, image: "https://images.unsplash.com/photo-1519741497674-611481863552?w=1000", experienceYears: 6, certification: "Event decoration specialist" },
    { title: "Banquet Chair Set", description: "Comfortable banquet chairs for weddings, receptions and corporate events.", categoryId: furniture.id, pricePerDay: 35, stockQuantity: 250, type: "ITEM" as const, image: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=1000", brand: "EventPro", model: "Banquet Chair", condition: "Good" },
    { title: "Premium Event Microbus", description: "Air-conditioned event transport with experienced driver included.", categoryId: transport.id, pricePerDay: 6500, stockQuantity: 2, type: "VEHICLE" as const, image: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=1000", seats: 14, driverIncluded: true }
  ];
  for (const item of examples) {
    const exists = await prisma.listing.findFirst({ where: { providerId: provider.id, title: item.title } });
    if (exists) continue;
    const listing = await prisma.listing.create({
      data: {
        providerId: provider.id, categoryId: item.categoryId, listingType: item.type,
        title: item.title, description: item.description, pricePerDay: item.pricePerDay,
        stockQuantity: item.stockQuantity, location: "Chattogram", status: "APPROVED",
        images: { create: [{ imageUrl: item.image }] }
      }
    });
    if (item.type === "ITEM") {
      await prisma.itemDetails.create({ data: { listingId: listing.id, brand: item.brand, model: item.model, condition: item.condition } });
    } else if (item.type === "VEHICLE") {
      await prisma.vehicleDetails.create({ data: { listingId: listing.id, seats: item.seats, driverIncluded: item.driverIncluded } });
    } else {
      await prisma.serviceDetails.create({ data: { listingId: listing.id, experienceYears: item.experienceYears, certification: item.certification } });
    }
  }

  const packageNames = [
    { name: "Essential Birthday Package", details: "Basic birthday backdrop, balloon decoration, cake table and event setup assistance.", basePrice: 18000 },
    { name: "Wedding Reception Package", details: "Reception stage design, entrance decoration, lighting coordination and setup team.", basePrice: 65000 }
  ];
  for (const item of packageNames) {
    await prisma.eventPackage.upsert({
      where: { id: `seed-${item.name.toLowerCase().replaceAll(" ", "-")}` },
      update: { ...item, isActive: true },
      create: { id: `seed-${item.name.toLowerCase().replaceAll(" ", "-")}`, providerId: provider.id, ...item }
    });
  }
  await prisma.siteSetting.upsert({ where: { key: "commissionPercent" }, update: {}, create: { key: "commissionPercent", value: process.env.PLATFORM_COMMISSION_PERCENT || "10" } });
  const welcomeAdmin = await prisma.notification.findFirst({ where: { userId: admin.id, title: "Welcome to the admin dashboard" } });
  if (!welcomeAdmin) await prisma.notification.create({ data: { userId: admin.id, title: "Welcome to the admin dashboard", message: "Review suppliers, listings, bookings and payout requests from one place." } });
  const welcomeProvider = await prisma.notification.findFirst({ where: { userId: provider.id, title: "Your supplier account is ready" } });
  if (!welcomeProvider) await prisma.notification.create({ data: { userId: provider.id, title: "Your supplier account is ready", message: "Manage your listings, booking requests and earnings here." } });
  console.log("Seed completed. Demo accounts use password Demo123!.");
}

main().catch((error) => { console.error(error); process.exit(1); }).finally(async () => { await prisma.$disconnect(); });
