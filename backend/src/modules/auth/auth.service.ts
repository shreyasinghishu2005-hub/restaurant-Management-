import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../prisma/prisma.service';
import { resolvePermissionsForRoles } from '../../common/rbac';
import { AuditService } from '../../common/audit.module';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly audit: AuditService,
  ) {}

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      include: {
        userRoles: { include: { role: true } },
        restaurant: true,
        branch: true,
        customer: true,
        employee: true,
      },
    });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid credentials or inactive account');
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid credentials');
    }
    if (user.restaurant && !user.restaurant.isActive) {
      throw new UnauthorizedException('Restaurant subscription is currently suspended');
    }

    const roles = user.userRoles.map((ur) => ur.role.name);
    const permissions = resolvePermissionsForRoles(roles);

    const payload = {
      sub: user.id,
      email: user.email,
      name: user.name,
      restaurantId: user.restaurantId,
      branchId: user.branchId,
      roles,
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: process.env.JWT_SECRET || 'smart-rms-dev-secret-2026',
      expiresIn: '7d',
    });

    await this.audit.log({
      restaurantId: user.restaurantId,
      branchId: user.branchId,
      userId: user.id,
      userName: user.name,
      userRole: roles.join(','),
      action: 'LOGIN',
      entity: 'User',
      entityId: user.id,
      details: `Signed in via email ${user.email}`,
    });

    return {
      accessToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        restaurantId: user.restaurantId,
        restaurantName: user.restaurant?.name ?? 'Smart RMS SaaS Platform',
        branchId: user.branchId,
        branchName: user.branch?.name ?? 'All Branches',
        roles,
        permissions,
        customerId: user.customer?.id ?? null,
        employeeId: user.employee?.id ?? null,
      },
    };
  }

  async registerCustomer(body: {
    name: string;
    email: string;
    phone: string;
    password: string;
    restaurantId?: string;
    branchId?: string;
    address?: string;
  }) {
    const email = body.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new BadRequestException('An account with this email already exists');
    }

    let restaurantId = body.restaurantId;
    let branchId = body.branchId;
    if (!restaurantId) {
      const firstRest = await this.prisma.restaurant.findFirst({ where: { isActive: true } });
      if (!firstRest) throw new BadRequestException('No active restaurant found');
      restaurantId = firstRest.id;
    }
    if (!branchId) {
      const firstBranch = await this.prisma.branch.findFirst({
        where: { restaurantId, isActive: true },
      });
      branchId = firstBranch?.id;
    }

    const customerRole = await this.prisma.role.upsert({
      where: { name: 'CUSTOMER' },
      update: {},
      create: { name: 'CUSTOMER', description: 'Consumer web & QR dining customer' },
    });

    const passwordHash = await bcrypt.hash(body.password, 10);
    const created = await this.prisma.user.create({
      data: {
        name: body.name,
        email,
        phone: body.phone,
        passwordHash,
        restaurantId,
        branchId: branchId ?? null,
        userRoles: { create: { roleId: customerRole.id } },
        customer: {
          create: {
            restaurantId,
            branchId: branchId ?? null,
            name: body.name,
            phone: body.phone,
            email,
            address: body.address ?? null,
            loyaltyPoints: 100,
            membershipTier: 'SILVER',
            segment: 'NEW',
          },
        },
      },
    });

    return this.login(created.email, body.password);
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        userRoles: { include: { role: true } },
        restaurant: { include: { branches: true } },
        branch: true,
        customer: true,
        employee: true,
      },
    });
    if (!user) throw new UnauthorizedException('User not found');
    const roles = user.userRoles.map((ur) => ur.role.name);
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      restaurantId: user.restaurantId,
      restaurantName: user.restaurant?.name ?? 'Smart RMS SaaS Platform',
      branches: user.restaurant?.branches ?? [],
      branchId: user.branchId,
      branchName: user.branch?.name ?? 'All Branches',
      roles,
      permissions: resolvePermissionsForRoles(roles),
      customer: user.customer,
      employee: user.employee,
    };
  }

  async getDemoAccounts() {
    const users = await this.prisma.user.findMany({
      include: { userRoles: { include: { role: true } }, branch: true, restaurant: true },
      orderBy: { createdAt: 'asc' },
      take: 15,
    });
    return users.map((u) => ({
      name: u.name,
      email: u.email,
      roles: u.userRoles.map((r) => r.role.name),
      branchName: u.branch?.name ?? 'Platform / HQ',
      restaurantName: u.restaurant?.name ?? 'Smart RMS SaaS',
    }));
  }
}
