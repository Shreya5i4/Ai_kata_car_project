import { VehiclesService } from './vehicles.service';

describe('VehiclesService', () => {
  let service: VehiclesService;

  beforeEach(() => {
    service = new VehiclesService();
  });

  it('creates a vehicle with validated stock and price', async () => {
    const vehicle = await service.create({
      make: 'Toyota',
      model: 'RAV4',
      category: 'SUV',
      price: 2850000,
      quantity: 4,
      year: 2026,
      fuelType: 'Petrol',
      transmission: 'Automatic',
      description: 'Electric hybrid SUV',
      imageUrl: 'https://example.com/rav4.jpg',
    });

    expect(vehicle.make).toBe('Toyota');
    expect(vehicle.quantity).toBe(4);
  });

  it('returns vehicles matching a make filter', async () => {
    await service.create({
      make: 'Toyota',
      model: 'Camry',
      category: 'Sedan',
      price: 2200000,
      quantity: 5,
    });

    await service.create({
      make: 'Honda',
      model: 'City',
      category: 'Sedan',
      price: 1800000,
      quantity: 2,
    });

    const result = await service.search({ make: 'Toyota' });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].make).toBe('Toyota');
  });

  it('prevents a purchase from driving inventory below zero', async () => {
    const vehicle = await service.create({
      make: 'BMW',
      model: '3 Series',
      category: 'Sedan',
      price: 5000000,
      quantity: 1,
    });

    await service.purchase(vehicle.id, { quantity: 1, userId: 'cust-1' });

    await expect(service.purchase(vehicle.id, { quantity: 1, userId: 'cust-2' })).rejects.toThrow(
      'Vehicle is out of stock',
    );
  });
});
