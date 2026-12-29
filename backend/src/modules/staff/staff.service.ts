import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../../common/audit.module';

@Injectable()
export class StaffService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async listEmployees(restaurantId: string, branchId: string | null, includeSalary: boolean) {
    const where: any = { restaurantId };
    if (branchId) where.branchId = branchId;
    const today = new Date().toISOString().slice(0, 10);

    const employees = await this.prisma.employee.findMany({
      where,
      include: {
        user: { include: { userRoles: { include: { role: true } } } },
        branch: true,
        attendances: { where: { date: today } },
        tasks: { where: { status: { not: 'DONE' } } },
      },
      orderBy: { employeeCode: 'asc' },
    });

    return employees.map((e) => ({
      id: e.id,
      employeeCode: e.employeeCode,
      name: e.user.name,
      email: e.user.email,
      phone: e.user.phone,
      branchId: e.branchId,
      branchName: e.branch.name,
      department: e.department,
      designation: e.designation,
      roles: e.user.userRoles.map((ur) => ur.role.name),
      salary: includeSalary ? e.salary : undefined,
      shiftPattern: e.shiftPattern,
      status: e.status,
      performanceScore: e.performanceScore,
      todayAttendance: e.attendances[0] ?? null,
      openTasksCount: e.tasks.length,
    }));
  }

  async getSalaries(restaurantId: string, branchId: string | null) {
    const where: any = { restaurantId };
    if (branchId) where.branchId = branchId;
    const employees = await this.prisma.employee.findMany({
      where,
      include: { user: true, branch: true },
      orderBy: { salary: 'desc' },
    });
    const totalPayroll = employees.reduce((s, e) => s + e.salary, 0);
    return {
      totalMonthlyPayroll: Number(totalPayroll.toFixed(2)),
      records: employees.map((e) => ({
        id: e.id,
        employeeCode: e.employeeCode,
        name: e.user.name,
        designation: e.designation,
        department: e.department,
        branchName: e.branch.name,
        salary: e.salary,
        status: e.status,
      })),
    };
  }

  async createEmployee(
    restaurantId: string,
    branchId: string,
    creatorName: string,
    body: {
      name: string;
      email: string;
      phone: string;
      password?: string;
      role: string;
      department: string;
      designation: string;
      salary: number;
      shiftPattern?: string;
      branchId?: string;
    },
  ) {
    const targetBranchId = body.branchId || branchId;
    const email = body.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) throw new BadRequestException('Email already registered');

    const role = await this.prisma.role.findUnique({ where: { name: body.role } });
    if (!role) throw new BadRequestException(`Unknown role ${body.role}`);

    const passwordHash = await bcrypt.hash(body.password || 'password123', 10);
    const empCode = `EMP-${Date.now().toString().slice(-4)}`;

    const user = await this.prisma.user.create({
      data: {
        restaurantId,
        branchId: targetBranchId,
        name: body.name,
        email,
        phone: body.phone,
        passwordHash,
        userRoles: { create: { roleId: role.id } },
        employee: {
          create: {
            restaurantId,
            branchId: targetBranchId,
            employeeCode: empCode,
            department: body.department,
            designation: body.designation,
            salary: Number(body.salary),
            shiftPattern: body.shiftPattern || 'MORNING',
          },
        },
      },
      include: { employee: true },
    });

    await this.audit.log({
      restaurantId,
      branchId: targetBranchId,
      userName: creatorName,
      action: 'CREATE_EMPLOYEE',
      entity: 'Employee',
      entityId: user.employee?.id,
      details: `Hired ${body.name} (${empCode}) as ${body.role}`,
    });

    return user;
  }

  async clockAttendance(userId: string, restaurantId: string, action: 'IN' | 'OUT', employeeIdOverride?: string) {
    const emp = employeeIdOverride
      ? await this.prisma.employee.findFirst({ where: { id: employeeIdOverride, restaurantId } })
      : await this.prisma.employee.findFirst({ where: { userId, restaurantId } });
    if (!emp) throw new NotFoundException('Employee profile not found');

    const today = new Date().toISOString().slice(0, 10);
    if (action === 'IN') {
      return this.prisma.attendance.upsert({
        where: { employeeId_date: { employeeId: emp.id, date: today } },
        update: { status: 'PRESENT' },
        create: { branchId: emp.branchId, employeeId: emp.id, date: today, status: 'PRESENT' },
      });
    } else {
      const existing = await this.prisma.attendance.findUnique({
        where: { employeeId_date: { employeeId: emp.id, date: today } },
      });
      if (!existing) throw new BadRequestException('Check-in record for today not found');
      const hours = Number(((Date.now() - existing.checkIn.getTime()) / 3600000).toFixed(2));
      return this.prisma.attendance.update({
        where: { id: existing.id },
        data: { checkOut: new Date(), hoursWorked: Math.max(0.1, hours) },
      });
    }
  }

  async listAttendance(restaurantId: string, branchId: string | null) {
    return this.prisma.attendance.findMany({
      where: {
        employee: { restaurantId, ...(branchId ? { branchId } : {}) },
      },
      include: { employee: { include: { user: true } } },
      orderBy: [{ date: 'desc' }, { checkIn: 'desc' }],
      take: 60,
    });
  }

  async listShifts(restaurantId: string, branchId: string | null) {
    return this.prisma.shift.findMany({
      where: { employee: { restaurantId, ...(branchId ? { branchId } : {}) } },
      include: { employee: { include: { user: true } } },
      orderBy: { shiftDate: 'desc' },
      take: 50,
    });
  }

  async createShift(restaurantId: string, branchId: string, body: any) {
    const emp = await this.prisma.employee.findFirst({ where: { id: body.employeeId, restaurantId } });
    if (!emp) throw new NotFoundException('Employee not found');
    return this.prisma.shift.create({
      data: {
        branchId: emp.branchId || branchId,
        employeeId: emp.id,
        shiftDate: body.shiftDate,
        startTime: body.startTime,
        endTime: body.endTime,
        station: body.station || 'FLOOR',
      },
    });
  }

  async listLeaves(restaurantId: string, branchId: string | null) {
    return this.prisma.leaveRequest.findMany({
      where: { employee: { restaurantId, ...(branchId ? { branchId } : {}) } },
      include: { employee: { include: { user: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async requestLeave(userId: string, restaurantId: string, body: any) {
    const emp = body.employeeId
      ? await this.prisma.employee.findFirst({ where: { id: body.employeeId, restaurantId } })
      : await this.prisma.employee.findFirst({ where: { userId, restaurantId } });
    if (!emp) throw new NotFoundException('Employee not found');
    return this.prisma.leaveRequest.create({
      data: {
        branchId: emp.branchId,
        employeeId: emp.id,
        leaveType: body.leaveType || 'CASUAL',
        startDate: body.startDate,
        endDate: body.endDate,
        reason: body.reason,
      },
    });
  }

  async updateLeaveStatus(restaurantId: string, id: string, status: string) {
    const leave = await this.prisma.leaveRequest.findFirst({
      where: { id, employee: { restaurantId } },
    });
    if (!leave) throw new NotFoundException('Leave request not found');
    return this.prisma.leaveRequest.update({ where: { id }, data: { status } });
  }

  async listTasks(restaurantId: string, branchId: string | null) {
    return this.prisma.staffTask.findMany({
      where: { employee: { restaurantId, ...(branchId ? { branchId } : {}) } },
      include: { employee: { include: { user: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createTask(restaurantId: string, body: any) {
    const emp = await this.prisma.employee.findFirst({ where: { id: body.employeeId, restaurantId } });
    if (!emp) throw new NotFoundException('Employee not found');
    return this.prisma.staffTask.create({
      data: {
        branchId: emp.branchId,
        employeeId: emp.id,
        title: body.title,
        priority: body.priority || 'NORMAL',
        dueAt: body.dueAt ?? null,
      },
    });
  }

  async updateTaskStatus(restaurantId: string, id: string, status: string) {
    const task = await this.prisma.staffTask.findFirst({ where: { id, employee: { restaurantId } } });
    if (!task) throw new NotFoundException('Task not found');
    return this.prisma.staffTask.update({ where: { id }, data: { status } });
  }

  async getActivityLogs(restaurantId: string, branchId: string | null) {
    return this.prisma.auditLog.findMany({
      where: { restaurantId, ...(branchId ? { branchId } : {}) },
      orderBy: { createdAt: 'desc' },
      take: 80,
    });
  }
}
