import { PrismaService } from '../src/prisma/prisma.service';
import { AuditService } from '../src/common/audit.module';
import { RealtimeGateway } from '../src/modules/realtime/realtime.module';
import { OrdersService } from '../src/modules/orders/orders.service';
import { KdsService } from '../src/modules/kds/kds.service';
import { BillingService } from '../src/modules/billing/billing.service';

describe('KDS Ready Alert & GST Split-Payment Billing Flow', () => {
  let prisma: PrismaService;
  let ordersService: OrdersService;
  let kdsService: KdsService;
  let billingService: BillingService;

  beforeAll(async () => {
    prisma = new PrismaService();
    await prisma.$connect();
    const audit = new AuditService(prisma);
    const realtime = new RealtimeGateway();
    ordersService = new OrdersService(prisma, audit, realtime);
    kdsService = new KdsService(prisma, realtime);
    billingService = new BillingService(prisma, audit, realtime);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('transitions KDS ticket to READY, generates GST invoice via split payment, and cleans up', async () => {
    const rest = await prisma.restaurant.findUniqueOrThrow({ where: { slug: 'petal-and-plate' } });
    const branch = await prisma.branch.findFirstOrThrow({ where: { restaurantId: rest.id, code: 'CP-HQ' } });
    const coffee = await prisma.menuItem.findFirstOrThrow({ where: { restaurantId: rest.id, name: 'Cold Coffee' } });
    const beans = await prisma.ingredient.findFirstOrThrow({ where: { restaurantId: rest.id, name: 'Espresso Beans' } });
    const invBefore = await prisma.inventory.findUniqueOrThrow({
      where: { branchId_ingredientId: { branchId: branch.id, ingredientId: beans.id } },
    });

    const order = await ordersService.createOrder({
      restaurantId: rest.id,
      branchId: branch.id,
      orderType: 'TAKEAWAY',
      customerName: 'Billing Spec Guest',
      sendToKitchenImmediately: true,
      items: [{ menuItemId: coffee.id, quantity: 2 }],
    });

    // Mark KDS ticket ready
    const ticket = order.kitchenTickets[0];
    await kdsService.updateTicketStatus(rest.id, ticket.id, 'READY');
    const afterKds = await ordersService.getOrder(rest.id, order.id);
    expect(afterKds.status).toBe('READY_TO_SERVE');

    // Split payment checkout (Cash + UPI)
    const half1 = Number((afterKds.totalAmount / 2).toFixed(2));
    const half2 = Number((afterKds.totalAmount - half1).toFixed(2));
    const settled = await billingService.checkout(rest.id, 'test-user', 'Cashier Test', {
      orderId: order.id,
      payments: [
        { method: 'CASH', amount: half1 },
        { method: 'UPI', amount: half2, reference: 'UPI-REF-001' },
      ],
    });

    expect(settled?.paymentStatus).toBe('PAID');
    expect(settled?.status).toBe('COMPLETED');
    expect(settled?.invoice?.cgst).toBeGreaterThan(0);
    expect(settled?.invoice?.sgst).toBeCloseTo(settled?.invoice?.cgst ?? 0, 2);
    expect(settled?.payments.length).toBe(2);

    // Clean up
    await prisma.inventory.update({
      where: { id: invBefore.id },
      data: { availableStock: invBefore.availableStock },
    });
    await prisma.stockMovement.deleteMany({ where: { referenceId: order.id } });
    await prisma.order.delete({ where: { id: order.id } });
  });
});
