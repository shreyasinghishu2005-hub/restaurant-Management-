import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { PERMS_KEY, PUBLIC_KEY, ROLES_KEY, resolvePermissionsForRoles } from './rbac';

export interface AuthUser {
  userId: string;
  email: string;
  name: string;
  restaurantId: string | null;
  branchId: string | null;
  roles: string[];
  permissions: string[];
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest();
    const authHeader: string | undefined = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Authentication token missing');
    }

    const token = authHeader.slice(7);
    let payload: any;
    try {
      payload = await this.jwtService.verifyAsync(token, {
        secret: process.env.JWT_SECRET || 'smart-rms-dev-secret-2026',
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }

    const roles: string[] = Array.isArray(payload.roles) ? payload.roles : [];
    const permissions = resolvePermissionsForRoles(roles);

    // Allow Owner/Admin/SuperAdmin to switch active branch via x-branch-id header safely
    const headerBranchId = req.headers['x-branch-id'] as string | undefined;
    const headerRestaurantId = req.headers['x-restaurant-id'] as string | undefined;
    const effectiveRestaurantId =
      roles.includes('SUPER_ADMIN') && headerRestaurantId ? headerRestaurantId : payload.restaurantId;
    const effectiveBranchId =
      (roles.includes('SUPER_ADMIN') || roles.includes('OWNER') || roles.includes('ADMIN')) &&
      headerBranchId
        ? headerBranchId
        : payload.branchId;

    const user: AuthUser = {
      userId: payload.sub,
      email: payload.email,
      name: payload.name,
      restaurantId: effectiveRestaurantId ?? null,
      branchId: effectiveBranchId ?? null,
      roles,
      permissions,
    };
    req.user = user;

    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (requiredRoles && requiredRoles.length > 0) {
      const hasRole = roles.some((r) => requiredRoles.includes(r)) || roles.includes('SUPER_ADMIN');
      if (!hasRole) {
        throw new ForbiddenException(`Role access denied. Required: ${requiredRoles.join(', ')}`);
      }
    }

    const requiredPerms = this.reflector.getAllAndOverride<string[]>(PERMS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (requiredPerms && requiredPerms.length > 0) {
      const hasAll =
        permissions.includes('*') ||
        requiredPerms.every((p) => permissions.includes(p));
      if (!hasAll) {
        throw new ForbiddenException(
          `Permission denied. Missing one of: ${requiredPerms.join(', ')}`,
        );
      }
    }

    return true;
  }
}
