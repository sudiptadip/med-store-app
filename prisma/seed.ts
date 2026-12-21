import dotenv from "dotenv";
import crypto from "crypto";

// Load .env.local first (Next.js convention), then fall back to .env
dotenv.config({ path: ".env.local" });
dotenv.config();
import { PrismaMssql } from "@prisma/adapter-mssql";
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "better-auth/crypto";
import { buildNormalizedMedicineKey } from "../src/modules/medicines/medicine.schemas";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL must be set in .env.local or environment before running seed.");
}

const adapter = new PrismaMssql(connectionString);
const prisma = new PrismaClient({ adapter });

const SAMPLE_MEDICINES = [
  {
    medicineCode: "MED-001",
    brandName: "Dolo 650",
    genericName: "Paracetamol",
    manufacturer: "Micro Labs",
    dosageForm: "Tablet",
    strength: "650 mg",
    packSize: "Strip of 15",
    category: "Pain & Fever",
    mrp: 34.5,
    sellingPrice: 31.0,
    stockQty: 180,
    lowStockThreshold: 20,
    requiresPrescription: false,
    batchNumber: "DL26-01",
    rackLocation: "A-01",
  },
  {
    medicineCode: "MED-002",
    brandName: "Azithral 500",
    genericName: "Azithromycin",
    manufacturer: "Alembic Pharmaceuticals",
    dosageForm: "Tablet",
    strength: "500 mg",
    packSize: "Strip of 5",
    category: "Antibiotics",
    mrp: 132.0,
    sellingPrice: 120.0,
    stockQty: 8,
    lowStockThreshold: 12,
    requiresPrescription: true,
    batchNumber: "AZ26-14",
    rackLocation: "B-04",
  },
  {
    medicineCode: "MED-003",
    brandName: "Augmentin 625 Duo",
    genericName: "Amoxicillin + Clavulanic Acid",
    manufacturer: "GSK",
    dosageForm: "Tablet",
    strength: "625 mg",
    packSize: "Strip of 10",
    category: "Antibiotics",
    mrp: 223.0,
    sellingPrice: 205.0,
    stockQty: 45,
    lowStockThreshold: 10,
    requiresPrescription: true,
    batchNumber: "AG26-09",
    rackLocation: "B-02",
  },
  {
    medicineCode: "MED-004",
    brandName: "Pan-D",
    genericName: "Pantoprazole + Domperidone",
    manufacturer: "Alkem Laboratories",
    dosageForm: "Capsule",
    strength: "40 mg / 30 mg",
    packSize: "Strip of 15",
    category: "Digestive Care",
    mrp: 215.0,
    sellingPrice: 198.0,
    stockQty: 92,
    lowStockThreshold: 15,
    requiresPrescription: true,
    batchNumber: "PD26-11",
    rackLocation: "C-03",
  },
  {
    medicineCode: "MED-005",
    brandName: "Cetrizine 10",
    genericName: "Cetirizine Hydrochloride",
    manufacturer: "Cipla",
    dosageForm: "Tablet",
    strength: "10 mg",
    packSize: "Strip of 10",
    category: "Allergy",
    mrp: 22.0,
    sellingPrice: 19.5,
    stockQty: 140,
    lowStockThreshold: 20,
    requiresPrescription: false,
    batchNumber: "CZ26-03",
    rackLocation: "A-06",
  },
  {
    medicineCode: "MED-006",
    brandName: "Glycomet-GP 2",
    genericName: "Glimepiride + Metformin",
    manufacturer: "USV",
    dosageForm: "Tablet",
    strength: "2 mg / 500 mg",
    packSize: "Strip of 15",
    category: "Diabetes",
    mrp: 165.0,
    sellingPrice: 150.0,
    stockQty: 0,
    lowStockThreshold: 10,
    requiresPrescription: true,
    batchNumber: "GM26-08",
    rackLocation: "D-01",
  },
  {
    medicineCode: "MED-007",
    brandName: "Benadryl Cough Formula",
    genericName: "Diphenhydramine + Ammonium Chloride",
    manufacturer: "Johnson & Johnson",
    dosageForm: "Syrup",
    strength: "150 ml",
    packSize: "150 ml Bottle",
    category: "Cold & Cough",
    mrp: 145.0,
    sellingPrice: 135.0,
    stockQty: 26,
    lowStockThreshold: 8,
    requiresPrescription: false,
    batchNumber: "BN26-22",
    rackLocation: "E-02",
  },
  {
    medicineCode: "MED-008",
    brandName: "Shelcal 500",
    genericName: "Calcium + Vitamin D3",
    manufacturer: "Torrent Pharma",
    dosageForm: "Tablet",
    strength: "500 mg / 250 IU",
    packSize: "Strip of 15",
    category: "Vitamins & Supplements",
    mrp: 144.0,
    sellingPrice: 132.0,
    stockQty: 6,
    lowStockThreshold: 10,
    requiresPrescription: false,
    batchNumber: "SC26-05",
    rackLocation: "F-04",
  },
];

async function main() {
  const superAdminName = process.env.SEED_SUPER_ADMIN_NAME || "Platform Super Admin";
  const superAdminEmail = (process.env.SEED_SUPER_ADMIN_EMAIL || "superadmin@medrx.local")
    .trim()
    .toLowerCase();
  const superAdminPassword = process.env.SEED_SUPER_ADMIN_PASSWORD || "ChangeMe@2026!";

  // 1. Seed Super Admin (idempotent)
  let superAdmin = await prisma.user.findUnique({ where: { email: superAdminEmail } });
  if (!superAdmin) {
    const hash = await hashPassword(superAdminPassword);
    const userId = crypto.randomUUID();
    superAdmin = await prisma.user.create({
      data: {
        id: userId,
        name: superAdminName,
        email: superAdminEmail,
        emailVerified: true,
        role: "SUPER_ADMIN",
        storeId: null,
        isActive: true,
        mustChangePassword: false,
      },
    });
    await prisma.account.create({
      data: {
        id: crypto.randomUUID(),
        accountId: userId,
        providerId: "credential",
        userId,
        password: hash,
      },
    });
    console.log(`Created Super Admin: ${superAdminEmail}`);
  } else {
    console.log(`Super Admin already exists: ${superAdminEmail}`);
  }

  // 2. Seed Demo Store (idempotent)
  const demoSlug = "city-care-pharmacy";
  let demoStore = await prisma.store.findUnique({ where: { slug: demoSlug } });
  if (!demoStore) {
    demoStore = await prisma.store.create({
      data: {
        id: crypto.randomUUID(),
        name: "City Care Pharmacy",
        slug: demoSlug,
        licenseNumber: "DL-20B-2026-0091",
        phone: "+91 98765 43210",
        email: "contact@citycare.local",
        address: "42 MG Road, Opposite City Hospital",
        city: "Bengaluru",
        state: "Karnataka",
        postalCode: "560001",
        openingHours: "Mon–Sun: 8:00 AM – 10:00 PM",
        isActive: true,
        isPublicVisible: true,
        showPricesPublicly: true,
        showExactQtyPublicly: false,
      },
    });

    const demoAdminEmail = "owner@citycare.local";
    const demoAdminPass = "StoreDemo@2026!";
    const demoUserId = crypto.randomUUID();
    const demoHash = await hashPassword(demoAdminPass);

    await prisma.user.create({
      data: {
        id: demoUserId,
        name: "Dr. Rajesh Verma",
        email: demoAdminEmail,
        emailVerified: true,
        role: "STORE_ADMIN",
        storeId: demoStore.id,
        isActive: true,
        mustChangePassword: false,
      },
    });

    await prisma.account.create({
      data: {
        id: crypto.randomUUID(),
        accountId: demoUserId,
        providerId: "credential",
        userId: demoUserId,
        password: demoHash,
      },
    });

    console.log(`Created demo store "${demoStore.name}" (/s/${demoSlug}) with admin: ${demoAdminEmail}`);
  } else {
    console.log(`Demo store already exists: /s/${demoSlug}`);
  }

  // 3. Seed sample medicines for demo store
  for (const med of SAMPLE_MEDICINES) {
    const normalizedKey = buildNormalizedMedicineKey({
      medicineCode: med.medicineCode,
      brandName: med.brandName,
      strength: med.strength,
      dosageForm: med.dosageForm,
      packSize: med.packSize,
    });

    await prisma.storeMedicine.upsert({
      where: {
        storeId_normalizedKey: {
          storeId: demoStore.id,
          normalizedKey,
        },
      },
      create: {
        storeId: demoStore.id,
        normalizedKey,
        ...med,
        isAvailable: med.stockQty > 0,
        isActive: true,
        expiryDate: new Date("2028-06-30"),
      },
      update: {},
    });
  }

  console.log(`Seeded ${SAMPLE_MEDICINES.length} medicines for ${demoStore.name}.`);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
