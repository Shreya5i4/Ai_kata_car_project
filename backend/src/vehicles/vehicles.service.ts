import { Injectable } from '@nestjs/common';
import { InventoryStatus, VehicleCategory } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export type VehicleCategoryValue = 'SUV' | 'Sedan' | 'Hatchback' | 'Truck' | 'EV';
export type InventoryStatusValue = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';

export interface VehicleInput {
  make: string;
  model: string;
  category: VehicleCategoryValue;
  price: number;
  quantity: number;
  description?: string;
  imageUrl?: string;
  year?: number;
  fuelType?: string;
  transmission?: string;
}

export interface PurchaseInput {
  quantity: number;
  userId: string;
}

export interface VehicleRecord extends VehicleInput {
  id: string;
  status: InventoryStatusValue;
}

@Injectable()
export class VehiclesService {
  private vehicles: VehicleRecord[] = [];

  constructor(private readonly prisma?: PrismaService) {}

  private getStatus(quantity: number): InventoryStatusValue {
    if (quantity > 5) return 'IN_STOCK';
    if (quantity >= 1) return 'LOW_STOCK';
    return 'OUT_OF_STOCK';
  }

  private toPrismaCategory(category: VehicleCategoryValue) {
    return category as unknown as VehicleCategory;
  }

  private toVehicleRecord(vehicle: any): VehicleRecord {
    return {
      id: vehicle.id,
      make: vehicle.make,
      model: vehicle.model,
      category: vehicle.category as VehicleCategoryValue,
      price: Number(vehicle.price),
      quantity: Number(vehicle.quantity),
      description: vehicle.description ?? undefined,
      imageUrl: vehicle.imageUrl ?? undefined,
      year: vehicle.year ?? undefined,
      fuelType: vehicle.fuelType ?? undefined,
      transmission: vehicle.transmission ?? undefined,
      status: (vehicle.status ?? this.getStatus(vehicle.quantity)) as InventoryStatusValue,
    };
  }

  private normalizeVehicle(vehicle: VehicleRecord): VehicleRecord {
    return {
      ...vehicle,
      status: this.getStatus(vehicle.quantity),
    };
  }

  async create(input: VehicleInput): Promise<VehicleRecord> {
    if (!input.make || !input.make.trim()) throw new Error('Make is required');
    if (!input.model || !input.model.trim()) throw new Error('Model is required');
    if (input.price <= 0) throw new Error('Price must be greater than zero');
    if (input.quantity < 0) throw new Error('Quantity cannot be negative');

    if (this.prisma) {
      const created = await this.prisma.vehicle.create({
        data: {
          make: input.make.trim(),
          model: input.model.trim(),
          category: this.toPrismaCategory(input.category),
          price: input.price,
          quantity: input.quantity,
          description: input.description,
          imageUrl: input.imageUrl,
          year: input.year,
          fuelType: input.fuelType,
          transmission: input.transmission,
          status: this.getStatus(input.quantity) as unknown as InventoryStatus,
        },
      });
      return this.toVehicleRecord(created);
    }

    const vehicle: VehicleRecord = {
      id: `vehicle-${this.vehicles.length + 1}`,
      ...input,
      make: input.make.trim(),
      model: input.model.trim(),
      category: input.category,
      status: this.getStatus(input.quantity),
    };

    this.vehicles.push(vehicle);
    return this.normalizeVehicle(vehicle);
  }

  async list(page = 1, limit = 12): Promise<{ items: VehicleRecord[]; total: number; page: number; limit: number; totalPages: number }> {
    const safePage = Number.isFinite(page) && page > 0 ? page : 1;
    const safeLimit = Number.isFinite(limit) && limit > 0 ? limit : 12;

    if (this.prisma) {
      const [total, all] = await Promise.all([
        this.prisma.vehicle.count(),
        this.prisma.vehicle.findMany({
          orderBy: { createdAt: 'desc' },
          skip: (safePage - 1) * safeLimit,
          take: safeLimit,
        }),
      ]);

      const items = all.map((vehicle) => this.toVehicleRecord(vehicle));
      return {
        items,
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.max(1, Math.ceil(total / safeLimit)),
      };
    }

    const all = this.vehicles.map((vehicle) => this.normalizeVehicle(vehicle));
    const total = all.length;
    const totalPages = Math.max(1, Math.ceil(total / safeLimit));
    const start = (safePage - 1) * safeLimit;
    const items = all.slice(start, start + safeLimit);

    return {
      items,
      total,
      page: safePage,
      limit: safeLimit,
      totalPages,
    };
  }

  async findById(id: string): Promise<VehicleRecord | undefined> {
    if (this.prisma) {
      const vehicle = await this.prisma.vehicle.findUnique({ where: { id } });
      return vehicle ? this.toVehicleRecord(vehicle) : undefined;
    }

    return this.vehicles.find((vehicle) => vehicle.id === id);
  }

  async search(filters: {
    make?: string;
    model?: string;
    category?: string;
    minPrice?: number;
    maxPrice?: number;
    availability?: string;
  }): Promise<{ items: VehicleRecord[]; total: number }> {
    if (this.prisma) {
      const where: any = {};

      if (filters.make) where.make = { contains: filters.make, mode: 'insensitive' };
      if (filters.model) where.model = { contains: filters.model, mode: 'insensitive' };
      if (filters.category) {
        const category = Object.values(VehicleCategory).find(
          (value) => value.toLowerCase() === filters.category?.toLowerCase(),
        );
        if (!category) return { items: [], total: 0 };
        where.category = { equals: category };
      }
      if (filters.minPrice != null) where.price = { gte: Number(filters.minPrice) };
      if (filters.maxPrice != null) where.price = { ...where.price, lte: Number(filters.maxPrice) };
      if (filters.availability) {
        const normalized = filters.availability.toUpperCase().replace(/\s+/g, '_');
        where.status = { equals: normalized };
      }

      const items = await this.prisma.vehicle.findMany({ where, orderBy: { createdAt: 'desc' } });
      return {
        items: items.map((vehicle) => this.toVehicleRecord(vehicle)),
        total: items.length,
      };
    }

    const items = this.vehicles.filter((vehicle) => {
      const byMake = !filters.make || vehicle.make.toLowerCase().includes(filters.make.toLowerCase());
      const byModel = !filters.model || vehicle.model.toLowerCase().includes(filters.model.toLowerCase());
      const byCategory = !filters.category || vehicle.category.toLowerCase() === filters.category.toLowerCase();
      const byMin = filters.minPrice == null || vehicle.price >= filters.minPrice;
      const byMax = filters.maxPrice == null || vehicle.price <= filters.maxPrice;
      const normalizedAvailability = filters.availability?.toUpperCase().replace(/\s+/g, '_');
      const byAvailability = !normalizedAvailability || this.getStatus(vehicle.quantity) === normalizedAvailability;

      return byMake && byModel && byCategory && byMin && byMax && byAvailability;
    });

    return {
      items: items.map((vehicle) => this.normalizeVehicle(vehicle)),
      total: items.length,
    };
  }

  async update(id: string, input: Partial<VehicleInput>): Promise<VehicleRecord> {
    if (this.prisma) {
      const existing = await this.prisma.vehicle.findUnique({ where: { id } });
      if (!existing) throw new Error('Vehicle not found');

      if (input.make !== undefined && (!input.make || !input.make.trim())) throw new Error('Make is required');
      if (input.model !== undefined && (!input.model || !input.model.trim())) throw new Error('Model is required');
      if (input.price !== undefined && input.price <= 0) throw new Error('Price must be greater than zero');
      if (input.quantity !== undefined && input.quantity < 0) throw new Error('Quantity cannot be negative');

      const updated = await this.prisma.vehicle.update({
        where: { id },
        data: {
          ...(input.make !== undefined ? { make: input.make.trim() } : {}),
          ...(input.model !== undefined ? { model: input.model.trim() } : {}),
          ...(input.category !== undefined ? { category: this.toPrismaCategory(input.category) } : {}),
          ...(input.price !== undefined ? { price: input.price } : {}),
          ...(input.quantity !== undefined ? { quantity: input.quantity, status: this.getStatus(input.quantity) as unknown as InventoryStatus } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
          ...(input.year !== undefined ? { year: input.year } : {}),
          ...(input.fuelType !== undefined ? { fuelType: input.fuelType } : {}),
          ...(input.transmission !== undefined ? { transmission: input.transmission } : {}),
        },
      });

      return this.toVehicleRecord(updated);
    }

    const vehicle = this.vehicles.find((item) => item.id === id);
    if (!vehicle) throw new Error('Vehicle not found');

    if (input.make !== undefined && (!input.make || !input.make.trim())) throw new Error('Make is required');
    if (input.model !== undefined && (!input.model || !input.model.trim())) throw new Error('Model is required');
    if (input.price !== undefined && input.price <= 0) throw new Error('Price must be greater than zero');
    if (input.quantity !== undefined && input.quantity < 0) throw new Error('Quantity cannot be negative');

    Object.assign(vehicle, input, {
      make: input.make ? input.make.trim() : vehicle.make,
      model: input.model ? input.model.trim() : vehicle.model,
      status: this.getStatus(input.quantity ?? vehicle.quantity),
    });

    return this.normalizeVehicle(vehicle);
  }

  async remove(id: string): Promise<void> {
    if (this.prisma) {
      const exists = await this.prisma.vehicle.findUnique({ where: { id } });
      if (!exists) throw new Error('Vehicle not found');
      await this.prisma.purchase.deleteMany({ where: { vehicleId: id } });
      await this.prisma.vehicle.delete({ where: { id } });
      return;
    }

    const vehicleIndex = this.vehicles.findIndex((item) => item.id === id);
    if (vehicleIndex === -1) throw new Error('Vehicle not found');
    this.vehicles.splice(vehicleIndex, 1);
  }

  async purchase(id: string, input: PurchaseInput): Promise<{ id: string; remaining: number; status: InventoryStatusValue }> {
    if (this.prisma) {
      const vehicle = await this.prisma.vehicle.findUnique({ where: { id } });
      if (!vehicle) throw new Error('Vehicle not found');
      if (vehicle.quantity <= 0) throw new Error('Vehicle is out of stock');
      if (input.quantity <= 0) throw new Error('Purchase quantity must be greater than zero');
      if (vehicle.quantity < input.quantity) throw new Error('Vehicle is out of stock');

      const updated = await this.prisma.$transaction(async (tx) => {
        const changed = await tx.vehicle.updateMany({
          where: { id, quantity: { gte: input.quantity } },
          data: { quantity: { decrement: input.quantity } },
        });
        if (changed.count !== 1) throw new Error('Vehicle is out of stock');

        const saved = await tx.vehicle.findUniqueOrThrow({ where: { id } });
        const status = this.getStatus(saved.quantity) as unknown as InventoryStatus;
        const withStatus = await tx.vehicle.update({ where: { id }, data: { status } });

        await tx.purchase.create({
          data: {
            vehicleId: id,
            userId: input.userId,
            quantity: input.quantity,
            priceAtPurchase: vehicle.price,
          },
        });

        return withStatus;
      });

      return { id, remaining: updated.quantity, status: this.getStatus(updated.quantity) };
    }

    const vehicle = this.vehicles.find((item) => item.id === id);
    if (!vehicle) throw new Error('Vehicle not found');
    if (vehicle.quantity <= 0) throw new Error('Vehicle is out of stock');
    if (input.quantity <= 0) throw new Error('Purchase quantity must be greater than zero');
    if (vehicle.quantity < input.quantity) throw new Error('Vehicle is out of stock');

    vehicle.quantity -= input.quantity;
    vehicle.status = this.getStatus(vehicle.quantity);

    return { id, remaining: vehicle.quantity, status: vehicle.status };
  }

  async restock(id: string, quantity: number): Promise<VehicleRecord> {
    if (this.prisma) {
      const vehicle = await this.prisma.vehicle.findUnique({ where: { id } });
      if (!vehicle) throw new Error('Vehicle not found');
      if (!Number.isFinite(quantity) || quantity <= 0) throw new Error('Restock quantity must be greater than zero');

      const updated = await this.prisma.vehicle.update({
        where: { id },
        data: {
          quantity: vehicle.quantity + quantity,
          status: this.getStatus(vehicle.quantity + quantity) as unknown as InventoryStatus,
        },
      });

      return this.toVehicleRecord(updated);
    }

    const vehicle = this.vehicles.find((item) => item.id === id);
    if (!vehicle) throw new Error('Vehicle not found');
    if (!Number.isFinite(quantity) || quantity <= 0) throw new Error('Restock quantity must be greater than zero');

    vehicle.quantity += quantity;
    vehicle.status = this.getStatus(vehicle.quantity);

    return this.normalizeVehicle(vehicle);
  }
}
