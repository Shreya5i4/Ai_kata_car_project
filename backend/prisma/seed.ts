import { InventoryStatus, PrismaClient, Role, VehicleCategory } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const adminPasswordHash = await bcrypt.hash('AdminPass123!', 10);
  const customerPasswordHash = await bcrypt.hash('CustomerPass123!', 10);

  await prisma.purchase.deleteMany();
  await prisma.vehicle.deleteMany();
  await prisma.user.deleteMany();

  const admin = await prisma.user.create({
    data: {
      name: 'DriveStock Admin',
      email: 'admin@drivestock.com',
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
    },
  });

  const customer1 = await prisma.user.create({
    data: {
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      passwordHash: customerPasswordHash,
      role: Role.CUSTOMER,
    },
  });

  const customer2 = await prisma.user.create({
    data: {
      name: 'Meera Singh',
      email: 'meera@example.com',
      passwordHash: customerPasswordHash,
      role: Role.CUSTOMER,
    },
  });

  const vehicles = [
    {
      make: 'Toyota',
      model: 'RAV4',
      category: VehicleCategory.SUV,
      price: 2850000,
      quantity: 8,
      description: 'Efficient and spacious SUV for city and highway runs.',
      imageUrl: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d',
      year: 2026,
      fuelType: 'Petrol',
      transmission: 'Automatic',
      status: InventoryStatus.IN_STOCK,
    },
    {
      make: 'Mahindra',
      model: 'Thar',
      category: VehicleCategory.SUV,
      price: 1820000,
      quantity: 3,
      description: 'Adventure-ready SUV with iconic style and rugged performance.',
      imageUrl: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7',
      year: 2025,
      fuelType: 'Diesel',
      transmission: 'Manual',
      status: InventoryStatus.LOW_STOCK,
    },
    {
      make: 'Mercedes',
      model: 'GLC',
      category: VehicleCategory.SUV,
      price: 6290000,
      quantity: 0,
      description: 'Premium luxury SUV with elegant comfort and technology.',
      imageUrl: 'https://images.unsplash.com/photo-1553440569-bcc63803a83d',
      year: 2026,
      fuelType: 'Petrol',
      transmission: 'Automatic',
      status: InventoryStatus.OUT_OF_STOCK,
    },
    {
      make: 'Honda',
      model: 'City',
      category: VehicleCategory.Sedan,
      price: 2200000,
      quantity: 6,
      description: 'Balanced city sedan with efficient performance and comfort.',
      imageUrl: 'https://images.unsplash.com/photo-1544636331-e26879cd4d9b',
      year: 2025,
      fuelType: 'Petrol',
      transmission: 'Automatic',
      status: InventoryStatus.IN_STOCK,
    },
    {
      make: 'Tata',
      model: 'Nexon',
      category: VehicleCategory.SUV,
      price: 1680000,
      quantity: 1,
      description: 'Compact SUV with modern interiors and strong value appeal.',
      imageUrl: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70',
      year: 2024,
      fuelType: 'Diesel',
      transmission: 'Manual',
      status: InventoryStatus.LOW_STOCK,
    },
    {
      make: 'Hyundai',
      model: 'Creta',
      category: VehicleCategory.SUV,
      price: 1960000,
      quantity: 9,
      description: 'Stylish urban SUV built for everyday practicality.',
      imageUrl: 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8',
      year: 2026,
      fuelType: 'Petrol',
      transmission: 'Automatic',
      status: InventoryStatus.IN_STOCK,
    },
  ];

  await prisma.vehicle.createMany({ data: vehicles });

  console.log(`Created admin user: ${admin.email}`);
  console.log(`Created customer: ${customer1.email}`);
  console.log(`Created customer: ${customer2.email}`);
  console.log(`Created ${vehicles.length} vehicles`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
