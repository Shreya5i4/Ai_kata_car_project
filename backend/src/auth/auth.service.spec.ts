import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    service = new AuthService();
  });

  it('registers a customer and hashes the password', async () => {
    const user = await service.register({
      name: 'Alice Driver',
      email: 'alice@example.com',
      password: 'SecurePass123!',
    });

    expect(user.email).toBe('alice@example.com');
    expect(user.role).toBe('CUSTOMER');
    expect(user.passwordHash).not.toBe('SecurePass123!');
    expect(user.passwordHash).toMatch(/\$2[aby]\$\d+\$/);
  });

  it('rejects duplicate email during registration', async () => {
    await service.register({
      name: 'Alice Driver',
      email: 'alice@example.com',
      password: 'SecurePass123!',
    });

    await expect(
      service.register({
        name: 'Alice Again',
        email: 'alice@example.com',
        password: 'AnotherPass123!',
      }),
    ).rejects.toThrow('Email already in use');
  });

  it('logs in with valid credentials and returns a JWT', async () => {
    await service.register({
      name: 'Alice Driver',
      email: 'alice@example.com',
      password: 'SecurePass123!',
    });

    const result = await service.login({
      email: 'alice@example.com',
      password: 'SecurePass123!',
    });

    expect(result.accessToken).toBeTruthy();
    expect(result.user.email).toBe('alice@example.com');
  });
});
