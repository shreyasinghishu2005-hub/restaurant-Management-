import { PrismaService } from '../src/prisma/prisma.service';
import { AuditService } from '../src/common/audit.module';
import { RealtimeGateway } from '../src/modules/realtime/realtime.module';
import { OrdersService } from '../src/modules/orders/orders.service';
import { TablesService } from '../src/modules/tables/tables.service';

describe('Orders, Tables & Recipe BOM Auto-Deduction', () => {
  let prisma: PrismaService;
  let ordersService: OrdersService;
  let tablesService: TablesService;

  beforeAll(async () => {
    prisma = new PrismaService();
    await prisma.$connect();
    const audit = new AuditService(prisma);
    const realtime = new RealtimeGateway();
    ordersService = new OrdersService(prisma, audit, realtime);
    tablesService = new TablesService(prisma, realtime);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('automatically deducts Paneer Tikka recipe ingredients when sent to KOT and cleans up test data', async () => {
    const rest = await prisma.restaurant.findUniqueOrThrow({ where: { slug: 'petal-and-plate' } });
    const branch = await prisma.branch.findFirstOrThrow({ where: { restaurantId: rest.id, code: 'CP-HQ' } });
    const paneerTikka = await prisma.menuItem.findFirstOrThrow({ where: { restaurantId: rest.id, name: 'Paneer Tikka' } });
    const paneerIng = await prisma.ingredient.findFirstOrThrow({ where: { restaurantId: rest.id, name: 'Paneer' } });

    const invBefore = await prisma.inventory.findUniqueOrThrow({
      where: { branchId_ingredientId: { branchId: branch.id, ingredientId: paneerIng.id } },
    });

    const order = await ordersService.createOrder({
      restaurantId: rest.id,
      branchId: branch.id,
      orderType: 'DINE_IN',
      customerName: 'BOM Jest Verification',
      sendToKitchenImmediately: true,
      items: [{ menuItemId: paneerTikka.id, quantity: 2 }],
    });

    const invAfter = await prisma.inventory.findUniqueOrThrow({
      where: { branchId_ingredientId: { branchId: branch.id, ingredientId: paneerIng.id } },
    });

    // 2 x 200g = 400g deducted
    expect(invBefore.availableStock - invAfter.availableStock).toBeCloseTo(400, 2);
    expect(order.kitchenTickets.length).toBeGreaterThanOrEqual(1);
    expect(order.inventoryDeducted).toBe(true);

    // Restore stock & clean up test order so seed data remains pristine
    await prisma.inventory.update({
      where: { id: invAfter.id },
      data: { availableStock: invBefore.availableStock },
    });
    await prisma.stockMovement.deleteMany({ where: { referenceId: order.id } });
    await prisma.order.delete({ where: { id: order.id } });
  });

  it('generates scannable SVG and DataURL QR code for a table', async () => {
    const rest = await prisma.restaurant.findUniqueOrThrow({ where: { slug: 'petal-and-plate' } });
    const branch = await prisma.branch.findFirstOrThrow({ where: { restaurantId: rest.id, code: 'CP-HQ' } });
    const table = await prisma.diningTable.findFirstOrThrow({ where: { branchId: branch.id } });

    const qr = await tablesService.getTableQr(rest.id, table.id);
    expect(qr.svg).toContain('<svg');
    expect(qr.dataUrl).toContain('data:image/png;base64');
    expect(qr.url).toContain(`/order/qr/${branch.id}/${table.id}`);
  });
});
