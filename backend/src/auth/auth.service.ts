import * as bcrypt from 'bcrypt';
import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'crypto';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export type UserRole = 'CUSTOMER' | 'ADMIN';

export interface RegisterUserDto {
  name: string;
  email: string;
  password: string;
}

export interface LoginUserDto {
  email: string;
  password: string;
}

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface StoredUser extends SafeUser {
  passwordHash: string;
}

@Injectable()
export class AuthService {
  private readonly users: StoredUser[] = [];

  constructor(
    private readonly jwtService?: JwtService,
    private readonly prisma?: PrismaService,
  ) {}

  async register(dto: RegisterUserDto): Promise<StoredUser> {
    const email = dto.email.trim().toLowerCase();
    const password = dto.password.trim();

    if (!dto.name || dto.name.trim().length < 2) {
      throw new Error('Name is required');
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('Invalid email');
    }

    if (password.length < 8) {
      throw new Error('Password must be at least 8 characters');
    }

    if (this.prisma) {
      const existing = await this.prisma.user.findUnique({ where: { email } });
      if (existing) {
        throw new ConflictException('Email already in use');
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = await this.prisma.user.create({
        data: {
          name: dto.name.trim(),
          email,
          passwordHash,
          role: Role.CUSTOMER,
        },
      });

      return { ...user, passwordHash, role: user.role as UserRole };
    }

    if (this.users.some((user) => user.email === email)) {
      throw new ConflictException('Email already in use');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user: StoredUser = {
      id: randomUUID(),
      name: dto.name.trim(),
      email,
      passwordHash,
      role: 'CUSTOMER',
    };

    this.users.push(user);
    return { ...user };
  }

  async login(dto: LoginUserDto): Promise<{ accessToken: string; user: SafeUser }> {
    const email = dto.email.trim().toLowerCase();

    if (this.prisma) {
      const user = await this.prisma.user.findUnique({ where: { email } });

      if (!user) {
        throw new UnauthorizedException('Invalid credentials');
      }

      const passwordMatches = await bcrypt.compare(dto.password, user.passwordHash);
      if (!passwordMatches) {
        throw new UnauthorizedException('Invalid credentials');
      }

      const payload = { sub: user.id, email: user.email, role: user.role as UserRole };
      const accessToken = this.jwtService?.sign
        ? this.jwtService.sign(payload)
        : Buffer.from(JSON.stringify(payload)).toString('base64');

      return {
        accessToken,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role as UserRole,
        },
      };
    }

    const user = this.users.find((record) => record.email === email);

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordMatches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = { sub: user.id, email: user.email, role: user.role };
    const accessToken = this.jwtService?.sign
      ? this.jwtService.sign(payload)
      : Buffer.from(JSON.stringify(payload)).toString('base64');

    return {
      accessToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }

  async findByEmail(email: string) {
    if (this.prisma) {
      return this.prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
    }

    return this.users.find((user) => user.email === email.trim().toLowerCase());
  }

  async findById(id: string) {
    if (this.prisma) {
      return this.prisma.user.findUnique({ where: { id } });
    }

    return this.users.find((user) => user.id === id);
  }
}
