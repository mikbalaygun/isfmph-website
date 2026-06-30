import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';

const ROLE_HIERARCHY: Record<string, string[]> = {
  SUPER_ADMIN: ['ADMIN'],
};

function expandRoles(userRoles: string[]): Set<string> {
  const expanded = new Set<string>(userRoles);
  for (const role of userRoles) {
    const inherited = ROLE_HIERARCHY[role];
    if (inherited) {
      for (const r of inherited) {
        expanded.add(r);
      }
    }
  }
  return expanded;
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new UnauthorizedException();
    }

    const effectiveRoles = expandRoles(user.roles ?? []);
    const hasRole = requiredRoles.some((role) => effectiveRoles.has(role));

    if (!hasRole) {
      throw new ForbiddenException();
    }

    return true;
  }
}
