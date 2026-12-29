import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { ROLE_PERMISSION_MAP } from '../src/common/rbac';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Smart Restaurant Management System database...');

  // 1. Roles & Permissions
  const allPerms = new Set<string>();
  Object.values(ROLE_PERMISSION_MAP).forEach((list) => list.forEach((p) => allPerms.add(p)));

  const permRecords = new Map<string, string>();
  for (const perm of allPerms) {
    const rec = await prisma.permission.upsert({
      where: { name: perm },
      update: {},
      create: { name: perm, module: perm.split(':')[0] || 'core', description: perm },
    });
    permRecords.set(perm, rec.id);
  }

  const roleRecords = new Map<string, string>();
  for (const [roleName, perms] of Object.entries(ROLE_PERMISSION_MAP)) {
    const role = await prisma.role.upsert({
      where: { name: roleName },
      update: {},
      create: { name: roleName, description: `${roleName} system role` },
    });
    roleRecords.set(roleName, role.id);

    for (const p of perms) {
      const pid = permRecords.get(p);
      if (pid) {
        await prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: role.id, permissionId: pid } },
          update: {},
          create: { roleId: role.id, permissionId: pid },
        });
      }
    }
  }

  // 2. Primary Multi-Branch Restaurant + Secondary SaaS Tenant
  const rest1 = await prisma.restaurant.upsert({
    where: { slug: 'petal-and-plate' },
    update: {},
    create: {
      name: 'Petal & Plate Bistro',
      slug: 'petal-and-plate',
      address: '42 Floral Avenue, Connaught Place, New Delhi',
      phone: '+91 98100 11223',
      email: 'hello@petalandplate.in',
      gstNumber: '07AABCP1234F1Z5',
      currency: 'INR',
      isActive: true,
      subscriptionPlan: 'PRO_MULTI_BRANCH',
      subscriptionCycle: 'MONTHLY',
      subscriptionStatus: 'ACTIVE',
      monthlyFee: 4999,
    },
  });

  const rest2 = await prisma.restaurant.upsert({
    where: { slug: 'lotus-spice-house' },
    update: {},
    create: {
      name: 'Lotus Spice House',
      slug: 'lotus-spice-house',
      address: '18 MG Road, Indiranagar, Bengaluru',
      phone: '+91 98450 33445',
      email: 'care@lotusspice.in',
      gstNumber: '29AABCL9876M1Z2',
      currency: 'INR',
      isActive: true,
      subscriptionPlan: 'GROWTH',
      subscriptionCycle: 'YEARLY',
      subscriptionStatus: 'ACTIVE',
      monthlyFee: 2999,
    },
  });

  const branch1 = await prisma.branch.upsert({
    where: { restaurantId_code: { restaurantId: rest1.id, code: 'CP-HQ' } },
    update: {},
    create: {
      restaurantId: rest1.id,
      name: 'Downtown Flagship',
      code: 'CP-HQ',
      location: 'Connaught Place, New Delhi',
      phone: '+91 98100 11223',
    },
  });

  const branch2 = await prisma.branch.upsert({
    where: { restaurantId_code: { restaurantId: rest1.id, code: 'GT-02' } },
    update: {},
    create: {
      restaurantId: rest1.id,
      name: 'Garden Terrace',
      code: 'GT-02',
      location: 'Hauz Khas Village, New Delhi',
      phone: '+91 98100 11229',
    },
  });

  const branchR2 = await prisma.branch.upsert({
    where: { restaurantId_code: { restaurantId: rest2.id, code: 'IND-01' } },
    update: {},
    create: {
      restaurantId: rest2.id,
      name: 'Indiranagar Main',
      code: 'IND-01',
      location: 'Indiranagar, Bengaluru',
      phone: '+91 98450 33445',
    },
  });

  const passwordHash = await bcrypt.hash('password123', 10);

  async function upsertUser(params: {
    email: string;
    name: string;
    phone: string;
    role: string;
    restaurantId: string | null;
    branchId: string | null;
    employee?: { code: string; dept: string; desig: string; salary: number; shift: string };
  }) {
    const user = await prisma.user.upsert({
      where: { email: params.email },
      update: {},
      create: {
        email: params.email,
        name: params.name,
        phone: params.phone,
        passwordHash,
        restaurantId: params.restaurantId,
        branchId: params.branchId,
      },
    });
    const roleId = roleRecords.get(params.role)!;
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: user.id, roleId } },
      update: {},
      create: { userId: user.id, roleId },
    });
    if (params.employee && params.restaurantId && params.branchId) {
      await prisma.employee.upsert({
        where: { userId: user.id },
        update: {},
        create: {
          restaurantId: params.restaurantId,
          branchId: params.branchId,
          userId: user.id,
          employeeCode: params.employee.code,
          department: params.employee.dept,
          designation: params.employee.desig,
          salary: params.employee.salary,
          shiftPattern: params.employee.shift,
          performanceScore: 4.7,
        },
      });
    }
    return user;
  }

  // 3. Seed Users across all 10 roles
  await upsertUser({
    email: 'superadmin@smartrms.io',
    name: 'Vikramaditya Rao (SaaS Super Admin)',
    phone: '+91 90000 00001',
    role: 'SUPER_ADMIN',
    restaurantId: null,
    branchId: null,
  });

  const ownerUser = await upsertUser({
    email: 'owner@petalandplate.in',
    name: 'Shreya Singh (Owner)',
    phone: '+91 98100 00010',
    role: 'OWNER',
    restaurantId: rest1.id,
    branchId: branch1.id,
    employee: { code: 'EMP-001', dept: 'Executive', desig: 'Founder & Owner', salary: 150000, shift: 'FULL_DAY' },
  });

  await upsertUser({
    email: 'admin@petalandplate.in',
    name: 'Ananya Verma (Admin)',
    phone: '+91 98100 00011',
    role: 'ADMIN',
    restaurantId: rest1.id,
    branchId: branch1.id,
    employee: { code: 'EMP-002', dept: 'Operations', desig: 'Restaurant Admin', salary: 75000, shift: 'FULL_DAY' },
  });

  await upsertUser({
    email: 'manager@petalandplate.in',
    name: 'Karan Malhotra (Manager)',
    phone: '+91 98100 00012',
    role: 'MANAGER',
    restaurantId: rest1.id,
    branchId: branch1.id,
    employee: { code: 'EMP-003', dept: 'Floor Ops', desig: 'Branch Manager', salary: 55000, shift: 'MORNING' },
  });

  await upsertUser({
    email: 'cashier@petalandplate.in',
    name: 'Neha Gupta (Cashier)',
    phone: '+91 98100 00013',
    role: 'CASHIER',
    restaurantId: rest1.id,
    branchId: branch1.id,
    employee: { code: 'EMP-004', dept: 'POS & Billing', desig: 'Head Cashier', salary: 28000, shift: 'MORNING' },
  });

  const waiterUser = await upsertUser({
    email: 'waiter@petalandplate.in',
    name: 'Rahul Sharma (Waiter)',
    phone: '+91 98100 00014',
    role: 'WAITER',
    restaurantId: rest1.id,
    branchId: branch1.id,
    employee: { code: 'EMP-005', dept: 'Floor Service', desig: 'Senior Captain', salary: 22000, shift: 'EVENING' },
  });

  await upsertUser({
    email: 'chef@petalandplate.in',
    name: 'Chef Arjun Kapoor',
    phone: '+91 98100 00015',
    role: 'CHEF',
    restaurantId: rest1.id,
    branchId: branch1.id,
    employee: { code: 'EMP-006', dept: 'Kitchen', desig: 'Executive Chef', salary: 62000, shift: 'FULL_DAY' },
  });

  await upsertUser({
    email: 'inventory@petalandplate.in',
    name: 'Meera Joshi (Inventory Manager)',
    phone: '+91 98100 00016',
    role: 'INVENTORY_MANAGER',
    restaurantId: rest1.id,
    branchId: branch1.id,
    employee: { code: 'EMP-007', dept: 'Supply Chain', desig: 'Stock Controller', salary: 34000, shift: 'MORNING' },
  });

  await upsertUser({
    email: 'delivery@petalandplate.in',
    name: 'Suresh Yadav (Delivery)',
    phone: '+91 98100 00017',
    role: 'DELIVERY_STAFF',
    restaurantId: rest1.id,
    branchId: branch1.id,
    employee: { code: 'EMP-008', dept: 'Logistics', desig: 'Delivery Rider', salary: 19000, shift: 'EVENING' },
  });

  // Second restaurant owner for SaaS isolation testing
  await upsertUser({
    email: 'owner@lotusspice.in',
    name: 'Devika Nair (Lotus Owner)',
    phone: '+91 98450 00010',
    role: 'OWNER',
    restaurantId: rest2.id,
    branchId: branchR2.id,
    employee: { code: 'LSH-001', dept: 'Executive', desig: 'Owner', salary: 120000, shift: 'FULL_DAY' },
  });

  // Consumer / Customer user
  const custUser = await upsertUser({
    email: 'customer@petalandplate.in',
    name: 'Aarav Mehta (Consumer)',
    phone: '+91 98999 77881',
    role: 'CUSTOMER',
    restaurantId: rest1.id,
    branchId: branch1.id,
  });

  const c1 = await prisma.customer.upsert({
    where: { restaurantId_phone: { restaurantId: rest1.id, phone: '+91 98999 77881' } },
    update: {},
    create: {
      restaurantId: rest1.id,
      branchId: branch1.id,
      userId: custUser.id,
      name: 'Aarav Mehta',
      phone: '+91 98999 77881',
      email: 'customer@petalandplate.in',
      address: 'B-24 Defence Colony, New Delhi',
      birthday: '1997-08-14',
      loyaltyPoints: 420,
      membershipTier: 'GOLD',
      segment: 'VIP',
      favoriteFood: 'Paneer Tikka',
    },
  });

  const c2 = await prisma.customer.upsert({
    where: { restaurantId_phone: { restaurantId: rest1.id, phone: '+91 98711 55442' } },
    update: {},
    create: {
      restaurantId: rest1.id,
      branchId: branch1.id,
      name: 'Priya Nair',
      phone: '+91 98711 55442',
      email: 'priya.nair@example.com',
      address: 'Sector 18, Noida',
      birthday: '1999-12-29',
      loyaltyPoints: 210,
      membershipTier: 'SILVER',
      segment: 'REGULAR',
      favoriteFood: 'Rose & Hibiscus Cooler',
    },
  });

  const c3 = await prisma.customer.upsert({
    where: { restaurantId_phone: { restaurantId: rest1.id, phone: '+91 98220 44118' } },
    update: {},
    create: {
      restaurantId: rest1.id,
      branchId: branch2.id,
      name: 'Rohan Kulkarni',
      phone: '+91 98220 44118',
      email: 'rohan.k@example.com',
      loyaltyPoints: 90,
      membershipTier: 'SILVER',
      segment: 'NEW',
      favoriteFood: 'Dal Makhani',
    },
  });

  // 4. Categories & Menu Items
  const catDefs = [
    { name: 'Starters', description: 'Charcoal & tandoor botanical appetizers', sortOrder: 1 },
    { name: 'Main Course', description: 'Slow-simmered heritage curries & breads', sortOrder: 2 },
    { name: 'Chinese', description: 'High-flame wok noodles & Manchurian specials', sortOrder: 3 },
    { name: 'Pizza & Woodfire', description: 'Hand-stretched sourdough artisanal pizzas', sortOrder: 4 },
    { name: 'Beverages', description: 'Craft cold brews, floral coolers & mocktails', sortOrder: 5 },
    { name: 'Desserts', description: 'Warm pastries, tarts & plated sweets', sortOrder: 6 },
  ];

  const categories = new Map<string, string>();
  for (const cd of catDefs) {
    const c = await prisma.category.upsert({
      where: { restaurantId_name: { restaurantId: rest1.id, name: cd.name } },
      update: {},
      create: { restaurantId: rest1.id, ...cd },
    });
    categories.set(cd.name, c.id);
  }

  const existingItems = await prisma.menuItem.count({ where: { restaurantId: rest1.id } });
  let paneerTikkaId = '';
  let dalMakhaniId = '';
  let noodlesId = '';
  let coldCoffeeId = '';
  let brownieId = '';
  let pizzaId = '';

  if (existingItems === 0) {
    const itemsData = [
      {
        cat: 'Starters',
        name: 'Paneer Tikka',
        description: 'Charcoal-grilled cottage cheese marinated in saffron yogurt, bell peppers & charred onions',
        price: 340,
        isVeg: true,
        station: 'MAIN_KITCHEN',
        prepTimeMins: 14,
        variants: [
          { name: 'Regular (6 pcs)', priceDelta: 0 },
          { name: 'Jumbo Platter (10 pcs)', priceDelta: 140 },
        ],
        addons: [
          { name: 'Extra Mint Chutney', price: 30 },
          { name: 'Roomali Roti', price: 55 },
        ],
      },
      {
        cat: 'Starters',
        name: 'Lotus Stem Honey Chilli',
        description: 'Crispy lotus stem tossed with sesame, toasted chilli oil & spring greens',
        price: 310,
        isVeg: true,
        station: 'CHINESE',
        prepTimeMins: 12,
        variants: [{ name: 'Standard', priceDelta: 0 }],
        addons: [{ name: 'Extra Sesame Dip', price: 35 }],
      },
      {
        cat: 'Main Course',
        name: 'Dal Makhani',
        description: '24-hour slow-simmered black urad lentils finished with cultured butter & cream',
        price: 380,
        isVeg: true,
        station: 'MAIN_KITCHEN',
        prepTimeMins: 15,
        variants: [
          { name: 'Half Bowl', priceDelta: -80 },
          { name: 'Full Handi', priceDelta: 0 },
        ],
        addons: [
          { name: 'Garlic Naan', price: 75 },
          { name: 'Jeera Rice', price: 140 },
        ],
      },
      {
        cat: 'Main Course',
        name: 'Old Delhi Butter Chicken',
        description: 'Tandoori chicken tikka folded into velvety heirloom tomato & fenugreek makhani gravy',
        price: 460,
        isVeg: false,
        station: 'MAIN_KITCHEN',
        prepTimeMins: 18,
        variants: [
          { name: 'Boneless', priceDelta: 40 },
          { name: 'Classic Bone-In', priceDelta: 0 },
        ],
        addons: [{ name: 'Butter Naan', price: 65 }],
      },
      {
        cat: 'Chinese',
        name: 'Hakka Noodles',
        description: 'Wok-tossed artisan wheat noodles with crunchy julienned vegetables & light soy',
        price: 290,
        isVeg: true,
        station: 'CHINESE',
        prepTimeMins: 10,
        variants: [
          { name: 'Veg Classic', priceDelta: 0 },
          { name: 'Burnt Garlic', priceDelta: 30 },
        ],
        addons: [{ name: 'Chilli Paneer Side', price: 120 }],
      },
      {
        cat: 'Chinese',
        name: 'Kung Pao Chicken',
        description: 'Diced chicken wok-seared with roasted cashews, Sichuan peppers & glossy glaze',
        price: 390,
        isVeg: false,
        station: 'CHINESE',
        prepTimeMins: 14,
        variants: [{ name: 'Standard', priceDelta: 0 }],
        addons: [{ name: 'Steamed Jasmine Rice', price: 130 }],
      },
      {
        cat: 'Pizza & Woodfire',
        name: 'Margherita Blossom Pizza',
        description: 'San Marzano tomato passata, fresh buffalo mozzarella, edible marigold petals & basil',
        price: 440,
        isVeg: true,
        station: 'PIZZA',
        prepTimeMins: 16,
        variants: [
          { name: '9-inch Personal', priceDelta: 0 },
          { name: '12-inch Artisan', priceDelta: 160 },
        ],
        addons: [
          { name: 'Extra Burrata', price: 140 },
          { name: 'Truffle Oil Drizzle', price: 80 },
        ],
      },
      {
        cat: 'Pizza & Woodfire',
        name: 'Smoked Pepperoni Flatbread',
        description: 'Crisp woodfired sourdough crust with cured pepperoni & hot wildflower honey',
        price: 520,
        isVeg: false,
        station: 'PIZZA',
        prepTimeMins: 16,
        variants: [{ name: '12-inch Artisan', priceDelta: 0 }],
        addons: [{ name: 'Extra Mozzarella', price: 90 }],
      },
      {
        cat: 'Beverages',
        name: 'Cold Coffee',
        description: 'Double-shot single-origin espresso blended with chilled cream & dark cocoa dust',
        price: 210,
        isVeg: true,
        station: 'BEVERAGE',
        prepTimeMins: 5,
        variants: [
          { name: 'Classic', priceDelta: 0 },
          { name: 'Hazelnut Velvet', priceDelta: 45 },
        ],
        addons: [{ name: 'Vanilla Gelato Float', price: 70 }],
      },
      {
        cat: 'Beverages',
        name: 'Rose & Hibiscus Cooler',
        description: 'House botanical infusion of damask rose petals, hibiscus tea & sparkling yuzu',
        price: 240,
        isVeg: true,
        isSeasonal: true,
        station: 'BEVERAGE',
        prepTimeMins: 4,
        variants: [{ name: 'Tall Glass', priceDelta: 0 }],
        addons: [{ name: 'Chia Pearls', price: 40 }],
      },
      {
        cat: 'Desserts',
        name: 'Brownie',
        description: 'Warm 70% Belgian dark chocolate walnut brownie served with salted caramel glaze',
        price: 260,
        isVeg: true,
        station: 'DESSERT',
        prepTimeMins: 8,
        variants: [
          { name: 'Single Warm Slice', priceDelta: 0 },
          { name: 'Sizzling Cast Iron', priceDelta: 70 },
        ],
        addons: [{ name: 'Madagascar Vanilla Scoop', price: 80 }],
      },
      {
        cat: 'Main Course',
        name: 'Botanical Royal Thali Combo',
        description: 'Combo platter: Paneer Tikka + Dal Makhani + 2 Butter Naan + Rose Cooler + Brownie',
        price: 699,
        isVeg: true,
        isCombo: true,
        station: 'MAIN_KITCHEN',
        prepTimeMins: 20,
        variants: [{ name: 'Chef Signature Combo', priceDelta: 0 }],
        addons: [],
      },
    ];

    for (const item of itemsData) {
      const created = await prisma.menuItem.create({
        data: {
          restaurantId: rest1.id,
          categoryId: categories.get(item.cat)!,
          name: item.name,
          description: item.description,
          price: item.price,
          isVeg: item.isVeg,
          isSeasonal: Boolean((item as any).isSeasonal),
          isCombo: Boolean((item as any).isCombo),
          station: item.station,
          prepTimeMins: item.prepTimeMins,
          variantsJson: JSON.stringify(item.variants),
          addonsJson: JSON.stringify(item.addons),
        },
      });
      if (item.name === 'Paneer Tikka') paneerTikkaId = created.id;
      if (item.name === 'Dal Makhani') dalMakhaniId = created.id;
      if (item.name === 'Hakka Noodles') noodlesId = created.id;
      if (item.name === 'Cold Coffee') coldCoffeeId = created.id;
      if (item.name === 'Brownie') brownieId = created.id;
      if (item.name === 'Margherita Blossom Pizza') pizzaId = created.id;
    }
  }

  // 5. Ingredients, Branch Inventory & Recipe BOM (Exact Paneer Tikka BOM from Spec!)
  const ingCount = await prisma.ingredient.count({ where: { restaurantId: rest1.id } });
  if (ingCount === 0) {
    const ingSpecs = [
      { name: 'Paneer', unit: 'g', costPerUnit: 0.48, reorderLevel: 2000, stockB1: 6000, stockB2: 3200, expiry: '2027-01-03' },
      { name: 'Capsicum', unit: 'g', costPerUnit: 0.09, reorderLevel: 1000, stockB1: 2400, stockB2: 1500, expiry: '2027-01-05' },
      { name: 'Onion', unit: 'g', costPerUnit: 0.05, reorderLevel: 3000, stockB1: 8500, stockB2: 5000, expiry: '2027-01-20' },
      { name: 'Oil', unit: 'ml', costPerUnit: 0.16, reorderLevel: 3000, stockB1: 12000, stockB2: 8000, expiry: '2027-06-30' },
      { name: 'Spices', unit: 'g', costPerUnit: 0.65, reorderLevel: 500, stockB1: 1800, stockB2: 900, expiry: '2027-08-15' },
      { name: 'Black Lentils', unit: 'g', costPerUnit: 0.14, reorderLevel: 2000, stockB1: 7500, stockB2: 4000, expiry: '2027-09-01' },
      { name: 'Fresh Cream', unit: 'ml', costPerUnit: 0.25, reorderLevel: 1500, stockB1: 950, stockB2: 1800, expiry: '2026-12-31' }, // Low stock + near expiry!
      { name: 'Mozzarella Cheese', unit: 'g', costPerUnit: 0.55, reorderLevel: 2000, stockB1: 1400, stockB2: 2600, expiry: '2027-01-10' }, // Low stock!
      { name: 'Hakka Wheat Noodles', unit: 'g', costPerUnit: 0.12, reorderLevel: 2000, stockB1: 5400, stockB2: 3100, expiry: '2027-04-12' },
      { name: 'Espresso Beans', unit: 'g', costPerUnit: 1.4, reorderLevel: 800, stockB1: 2200, stockB2: 1100, expiry: '2027-05-01' },
      { name: 'Belgian Dark Chocolate', unit: 'g', costPerUnit: 0.9, reorderLevel: 1000, stockB1: 3000, stockB2: 1800, expiry: '2027-07-01' },
    ];

    const ingMap = new Map<string, string>();
    for (const spec of ingSpecs) {
      const ing = await prisma.ingredient.create({
        data: {
          restaurantId: rest1.id,
          name: spec.name,
          unit: spec.unit,
          costPerUnit: spec.costPerUnit,
          reorderLevel: spec.reorderLevel,
          expiryDate: spec.expiry,
        },
      });
      ingMap.set(spec.name, ing.id);

      await prisma.inventory.create({
        data: {
          restaurantId: rest1.id,
          branchId: branch1.id,
          ingredientId: ing.id,
          availableStock: spec.stockB1,
        },
      });
      await prisma.inventory.create({
        data: {
          restaurantId: rest1.id,
          branchId: branch2.id,
          ingredientId: ing.id,
          availableStock: spec.stockB2,
        },
      });
    }

    // Recipe BOMs
    if (paneerTikkaId) {
      await prisma.recipe.create({
        data: {
          restaurantId: rest1.id,
          menuItemId: paneerTikkaId,
          notes: 'Standard 1 portion Paneer Tikka BOM',
          recipeItems: {
            create: [
              { ingredientId: ingMap.get('Paneer')!, quantity: 200 },
              { ingredientId: ingMap.get('Capsicum')!, quantity: 50 },
              { ingredientId: ingMap.get('Onion')!, quantity: 50 },
              { ingredientId: ingMap.get('Oil')!, quantity: 20 },
              { ingredientId: ingMap.get('Spices')!, quantity: 10 },
            ],
          },
        },
      });
    }
    if (dalMakhaniId) {
      await prisma.recipe.create({
        data: {
          restaurantId: rest1.id,
          menuItemId: dalMakhaniId,
          notes: 'Slow-simmered Dal Makhani portion BOM',
          recipeItems: {
            create: [
              { ingredientId: ingMap.get('Black Lentils')!, quantity: 180 },
              { ingredientId: ingMap.get('Fresh Cream')!, quantity: 40 },
              { ingredientId: ingMap.get('Spices')!, quantity: 12 },
            ],
          },
        },
      });
    }
    if (noodlesId) {
      await prisma.recipe.create({
        data: {
          restaurantId: rest1.id,
          menuItemId: noodlesId,
          recipeItems: {
            create: [
              { ingredientId: ingMap.get('Hakka Wheat Noodles')!, quantity: 220 },
              { ingredientId: ingMap.get('Capsicum')!, quantity: 40 },
              { ingredientId: ingMap.get('Onion')!, quantity: 40 },
              { ingredientId: ingMap.get('Oil')!, quantity: 25 },
            ],
          },
        },
      });
    }
    if (pizzaId) {
      await prisma.recipe.create({
        data: {
          restaurantId: rest1.id,
          menuItemId: pizzaId,
          recipeItems: {
            create: [
              { ingredientId: ingMap.get('Mozzarella Cheese')!, quantity: 140 },
              { ingredientId: ingMap.get('Oil')!, quantity: 15 },
            ],
          },
        },
      });
    }
    if (coldCoffeeId) {
      await prisma.recipe.create({
        data: {
          restaurantId: rest1.id,
          menuItemId: coldCoffeeId,
          recipeItems: {
            create: [
              { ingredientId: ingMap.get('Espresso Beans')!, quantity: 18 },
              { ingredientId: ingMap.get('Fresh Cream')!, quantity: 35 },
            ],
          },
        },
      });
    }
    if (brownieId) {
      await prisma.recipe.create({
        data: {
          restaurantId: rest1.id,
          menuItemId: brownieId,
          recipeItems: {
            create: [{ ingredientId: ingMap.get('Belgian Dark Chocolate')!, quantity: 65 }],
          },
        },
      });
    }

    // Suppliers & Price Comparison
    const sup1 = await prisma.supplier.create({
      data: {
        restaurantId: rest1.id,
        supplierName: 'FreshDairy & Artisan Farms',
        contactPerson: 'Rajesh Khanna',
        phone: '+91 98111 22001',
        email: 'orders@freshdairy.in',
        address: 'Okhla Phase II, New Delhi',
        rating: 4.8,
        paymentTerms: 'NET_15',
      },
    });
    const sup2 = await prisma.supplier.create({
      data: {
        restaurantId: rest1.id,
        supplierName: 'Botanical Greens & Produce Co.',
        contactPerson: 'Sunita Devi',
        phone: '+91 98111 22002',
        email: 'supply@botanicalgreens.in',
        address: 'Azadpur Mandi, New Delhi',
        rating: 4.6,
        paymentTerms: 'COD',
      },
    });

    await prisma.supplierMaterialPrice.createMany({
      data: [
        { supplierId: sup1.id, ingredientId: ingMap.get('Paneer')!, unitPrice: 0.46, leadTimeDays: 1 },
        { supplierId: sup2.id, ingredientId: ingMap.get('Paneer')!, unitPrice: 0.51, leadTimeDays: 2 },
        { supplierId: sup1.id, ingredientId: ingMap.get('Fresh Cream')!, unitPrice: 0.24, leadTimeDays: 1 },
        { supplierId: sup2.id, ingredientId: ingMap.get('Capsicum')!, unitPrice: 0.08, leadTimeDays: 1 },
        { supplierId: sup1.id, ingredientId: ingMap.get('Mozzarella Cheese')!, unitPrice: 0.53, leadTimeDays: 2 },
      ],
    });

    await prisma.purchaseOrder.create({
      data: {
        restaurantId: rest1.id,
        branchId: branch1.id,
        supplierId: sup1.id,
        poNumber: 'PO-2026-1001',
        status: 'DELIVERED',
        paymentStatus: 'PAID',
        totalAmount: 9600,
        expectedDelivery: '2026-12-27',
        deliveredAt: new Date(),
        invoiceNumber: 'FD-INV-882',
        items: {
          create: [
            { ingredientId: ingMap.get('Paneer')!, quantity: 10000, unitPrice: 0.46, totalPrice: 4600 },
            { ingredientId: ingMap.get('Mozzarella Cheese')!, quantity: 9434, unitPrice: 0.53, totalPrice: 5000 },
          ],
        },
      },
    });
  }

  // 6. Dining Tables (All 7 statuses represented!)
  const tableCount = await prisma.diningTable.count({ where: { branchId: branch1.id } });
  const seededTables: any[] = [];
  if (tableCount === 0) {
    const tDefs = [
      { tableNumber: 'T1', cap: 2, zone: 'WINDOW_FLORAL', status: 'AVAILABLE' },
      { tableNumber: 'T2', cap: 4, zone: 'MAIN_HALL', status: 'OCCUPIED', cust: 'Aarav Mehta' },
      { tableNumber: 'T3', cap: 4, zone: 'MAIN_HALL', status: 'FOOD_PREPARING', cust: 'Priya Nair' },
      { tableNumber: 'T4', cap: 6, zone: 'GARDEN_PATIO', status: 'RESERVED', cust: 'Kapoor Family' },
      { tableNumber: 'T5', cap: 2, zone: 'WINDOW_FLORAL', status: 'WAITING_FOR_ORDER', cust: 'Walk-in Guest' },
      { tableNumber: 'T6', cap: 4, zone: 'GARDEN_PATIO', status: 'BILLING_PENDING', cust: 'Rohan & Team' },
      { tableNumber: 'T7', cap: 8, zone: 'PRIVATE_LOUNGE', status: 'AVAILABLE' },
      { tableNumber: 'T8', cap: 4, zone: 'MAIN_HALL', status: 'CLEANING' },
    ];
    for (const td of tDefs) {
      const t = await prisma.diningTable.create({
        data: {
          restaurantId: rest1.id,
          branchId: branch1.id,
          tableNumber: td.tableNumber,
          seatingCapacity: td.cap,
          zone: td.zone,
          status: td.status,
          currentCustomerName: td.cust ?? null,
          assignedWaiterId: waiterUser.id,
          assignedWaiterName: waiterUser.name,
          reservationTime: td.status === 'RESERVED' ? new Date(Date.now() + 3600000) : null,
          qrToken: `qr-${branch1.code.toLowerCase()}-${td.tableNumber.toLowerCase()}`,
        },
      });
      seededTables.push(t);
    }
    for (let i = 1; i <= 4; i++) {
      await prisma.diningTable.create({
        data: {
          restaurantId: rest1.id,
          branchId: branch2.id,
          tableNumber: `G${i}`,
          seatingCapacity: i % 2 === 0 ? 4 : 6,
          zone: 'TERRACE',
          status: i === 1 ? 'OCCUPIED' : 'AVAILABLE',
          qrToken: `qr-${branch2.code.toLowerCase()}-g${i}`,
        },
      });
    }
  }

  // 7. Seed Orders, KDS Tickets, Invoices & Expenses for live analytics & AI Forecast
  const existingOrders = await prisma.order.count({ where: { restaurantId: rest1.id } });
  const menuItemsAll = await prisma.menuItem.findMany({ where: { restaurantId: rest1.id } });
  if (existingOrders === 0 && menuItemsAll.length >= 4) {
    const t2 = seededTables.find((t) => t.tableNumber === 'T2');
    const t3 = seededTables.find((t) => t.tableNumber === 'T3');
    const t6 = seededTables.find((t) => t.tableNumber === 'T6');

    // Historical completed orders across last 7 days for AI prediction & analytics
    for (let dayOffset = 6; dayOffset >= 1; dayOffset--) {
      const dt = new Date(Date.now() - dayOffset * 86400000);
      const countForDay = 2 + (dayOffset % 3);
      for (let k = 0; k < countForDay; k++) {
        const m1 = menuItemsAll[(dayOffset + k) % menuItemsAll.length];
        const m2 = menuItemsAll[(dayOffset + k + 2) % menuItemsAll.length];
        const subtotal = m1.price * 2 + m2.price;
        const tax = Number((subtotal * 0.05).toFixed(2));
        const total = Number((subtotal + tax).toFixed(2));
        const ordNum = `ORD-HIST-${dayOffset}-${k}`;
        const ord = await prisma.order.create({
          data: {
            restaurantId: rest1.id,
            branchId: k % 2 === 0 ? branch1.id : branch2.id,
            orderNumber: ordNum,
            orderType: k % 2 === 0 ? 'DINE_IN' : 'ONLINE',
            status: 'COMPLETED',
            customerId: c1.id,
            customerName: c1.name,
            customerPhone: c1.phone,
            subtotal,
            taxAmount: tax,
            totalAmount: total,
            paymentStatus: 'PAID',
            inventoryDeducted: true,
            createdAt: dt,
            updatedAt: dt,
            items: {
              create: [
                {
                  menuItemId: m1.id,
                  itemName: m1.name,
                  quantity: 2,
                  unitPrice: m1.price,
                  station: m1.station,
                  kdsStatus: 'READY',
                  totalPrice: m1.price * 2,
                },
                {
                  menuItemId: m2.id,
                  itemName: m2.name,
                  quantity: 1,
                  unitPrice: m2.price,
                  station: m2.station,
                  kdsStatus: 'READY',
                  totalPrice: m2.price,
                },
              ],
            },
          },
        });
        await prisma.payment.create({
          data: {
            restaurantId: rest1.id,
            branchId: ord.branchId,
            orderId: ord.id,
            amount: total,
            method: k % 2 === 0 ? 'UPI' : 'CARD',
            status: 'COMPLETED',
            createdAt: dt,
          },
        });
        await prisma.invoice.create({
          data: {
            restaurantId: rest1.id,
            branchId: ord.branchId,
            orderId: ord.id,
            invoiceNumber: `INV-${ordNum}`,
            subtotal,
            discount: 0,
            cgst: Number((tax / 2).toFixed(2)),
            sgst: Number((tax / 2).toFixed(2)),
            taxTotal: tax,
            grandTotal: total,
            createdAt: dt,
          },
        });
      }
    }

    // Today's active live orders (Preparing, Ready to Serve, Completed)
    const pt = menuItemsAll.find((m) => m.name === 'Paneer Tikka') || menuItemsAll[0];
    const dm = menuItemsAll.find((m) => m.name === 'Dal Makhani') || menuItemsAll[1];
    const hk = menuItemsAll.find((m) => m.name === 'Hakka Noodles') || menuItemsAll[2];
    const cc = menuItemsAll.find((m) => m.name === 'Cold Coffee') || menuItemsAll[3];

    const live1 = await prisma.order.create({
      data: {
        restaurantId: rest1.id,
        branchId: branch1.id,
        orderNumber: 'ORD-2026-501',
        orderType: 'DINE_IN',
        status: 'PREPARING',
        tableId: t3?.id,
        customerId: c2.id,
        customerName: 'Priya Nair',
        customerPhone: c2.phone,
        waiterId: waiterUser.id,
        subtotal: pt.price + hk.price + cc.price,
        taxAmount: Number(((pt.price + hk.price + cc.price) * 0.05).toFixed(2)),
        totalAmount: Number(((pt.price + hk.price + cc.price) * 1.05).toFixed(2)),
        paymentStatus: 'UNPAID',
        inventoryDeducted: true,
        items: {
          create: [
            { menuItemId: pt.id, itemName: pt.name, quantity: 1, unitPrice: pt.price, station: pt.station, kdsStatus: 'PREPARING', specialInstructions: 'Extra smoky char', totalPrice: pt.price },
            { menuItemId: hk.id, itemName: hk.name, quantity: 1, unitPrice: hk.price, station: hk.station, kdsStatus: 'PREPARING', totalPrice: hk.price },
            { menuItemId: cc.id, itemName: cc.name, quantity: 1, unitPrice: cc.price, station: cc.station, kdsStatus: 'READY', totalPrice: cc.price },
          ],
        },
      },
    });
    await prisma.kitchenTicket.createMany({
      data: [
        { restaurantId: rest1.id, branchId: branch1.id, orderId: live1.id, ticketNumber: 'KOT-501-MAIN', station: 'MAIN_KITCHEN', priority: 'HIGH', status: 'PREPARING', startedAt: new Date(Date.now() - 420000) },
        { restaurantId: rest1.id, branchId: branch1.id, orderId: live1.id, ticketNumber: 'KOT-501-CHIN', station: 'CHINESE', priority: 'NORMAL', status: 'PREPARING', startedAt: new Date(Date.now() - 360000) },
      ],
    });

    const live2 = await prisma.order.create({
      data: {
        restaurantId: rest1.id,
        branchId: branch1.id,
        orderNumber: 'ORD-2026-502',
        orderType: 'QR_ORDERING',
        status: 'READY_TO_SERVE',
        tableId: t2?.id,
        customerId: c1.id,
        customerName: 'Aarav Mehta',
        customerPhone: c1.phone,
        waiterId: waiterUser.id,
        subtotal: dm.price + pt.price,
        taxAmount: Number(((dm.price + pt.price) * 0.05).toFixed(2)),
        totalAmount: Number(((dm.price + pt.price) * 1.05).toFixed(2)),
        paymentStatus: 'UNPAID',
        inventoryDeducted: true,
        items: {
          create: [
            { menuItemId: dm.id, itemName: dm.name, quantity: 1, unitPrice: dm.price, station: dm.station, kdsStatus: 'READY', totalPrice: dm.price },
            { menuItemId: pt.id, itemName: pt.name, quantity: 1, unitPrice: pt.price, station: pt.station, kdsStatus: 'READY', totalPrice: pt.price },
          ],
        },
      },
    });
    await prisma.kitchenTicket.create({
      data: {
        restaurantId: rest1.id,
        branchId: branch1.id,
        orderId: live2.id,
        ticketNumber: 'KOT-502-MAIN',
        station: 'MAIN_KITCHEN',
        priority: 'NORMAL',
        status: 'READY',
        startedAt: new Date(Date.now() - 780000),
        readyAt: new Date(),
      },
    });

    if (t6) {
      const live3 = await prisma.order.create({
        data: {
          restaurantId: rest1.id,
          branchId: branch1.id,
          orderNumber: 'ORD-2026-503',
          orderType: 'DINE_IN',
          status: 'COMPLETED',
          tableId: t6.id,
          customerId: c3.id,
          customerName: 'Rohan Kulkarni',
          subtotal: pt.price * 2 + cc.price * 2,
          taxAmount: Number(((pt.price * 2 + cc.price * 2) * 0.05).toFixed(2)),
          totalAmount: Number(((pt.price * 2 + cc.price * 2) * 1.05).toFixed(2)),
          paymentStatus: 'PAID',
          inventoryDeducted: true,
          items: {
            create: [
              { menuItemId: pt.id, itemName: pt.name, quantity: 2, unitPrice: pt.price, station: pt.station, kdsStatus: 'READY', totalPrice: pt.price * 2 },
              { menuItemId: cc.id, itemName: cc.name, quantity: 2, unitPrice: cc.price, station: cc.station, kdsStatus: 'READY', totalPrice: cc.price * 2 },
            ],
          },
        },
      });
      await prisma.payment.create({
        data: {
          restaurantId: rest1.id,
          branchId: branch1.id,
          orderId: live3.id,
          amount: live3.totalAmount,
          method: 'UPI',
          status: 'COMPLETED',
        },
      });
      await prisma.invoice.create({
        data: {
          restaurantId: rest1.id,
          branchId: branch1.id,
          orderId: live3.id,
          invoiceNumber: 'INV-2026-503',
          subtotal: live3.subtotal,
          discount: 0,
          cgst: Number((live3.taxAmount / 2).toFixed(2)),
          sgst: Number((live3.taxAmount / 2).toFixed(2)),
          taxTotal: live3.taxAmount,
          grandTotal: live3.totalAmount,
        },
      });
    }
  }

  // 8. Coupons, Expenses, Feedback, Staff Shifts & Attendance, SaaS Billing
  await prisma.coupon.upsert({
    where: { restaurantId_code: { restaurantId: rest1.id, code: 'BLOOM20' } },
    update: {},
    create: {
      restaurantId: rest1.id,
      code: 'BLOOM20',
      discountType: 'PERCENT',
      discountValue: 20,
      minOrderAmount: 400,
      maxDiscount: 200,
      validUntil: '2027-03-31',
    },
  });
  await prisma.coupon.upsert({
    where: { restaurantId_code: { restaurantId: rest1.id, code: 'WELCOME100' } },
    update: {},
    create: {
      restaurantId: rest1.id,
      code: 'WELCOME100',
      discountType: 'FLAT',
      discountValue: 100,
      minOrderAmount: 500,
      validUntil: '2027-06-30',
    },
  });

  const expCount = await prisma.expense.count({ where: { restaurantId: rest1.id } });
  if (expCount === 0) {
    const today = new Date().toISOString().slice(0, 10);
    await prisma.expense.createMany({
      data: [
        { restaurantId: rest1.id, branchId: branch1.id, category: 'RAW_MATERIAL', title: 'Daily Fresh Dairy & Produce', amount: 1850, expenseDate: today, paymentMethod: 'UPI' },
        { restaurantId: rest1.id, branchId: branch1.id, category: 'ELECTRICITY', title: 'Kitchen & HVAC Power Bill', amount: 650, expenseDate: today, paymentMethod: 'BANK' },
        { restaurantId: rest1.id, branchId: branch1.id, category: 'MARKETING', title: 'Instagram Botanical Menu Campaign', amount: 420, expenseDate: today, paymentMethod: 'CARD' },
        { restaurantId: rest1.id, branchId: branch1.id, category: 'RENT', title: 'Flagship Lease Allocation', amount: 2200, expenseDate: today, paymentMethod: 'BANK' },
      ],
    });
  }

  const fbCount = await prisma.feedback.count({ where: { restaurantId: rest1.id } });
  if (fbCount === 0) {
    await prisma.feedback.createMany({
      data: [
        { restaurantId: rest1.id, branchId: branch1.id, customerId: c1.id, customerName: c1.name, rating: 5, comment: 'Stunning botanical ambience and the Paneer Tikka arrived piping hot via QR order!' },
        { restaurantId: rest1.id, branchId: branch1.id, customerId: c2.id, customerName: c2.name, rating: 5, comment: 'Rose & Hibiscus Cooler is refreshing and table service was super quick.' },
      ],
    });
  }

  // Attendance for today
  const todayStr = new Date().toISOString().slice(0, 10);
  const emps = await prisma.employee.findMany({ where: { restaurantId: rest1.id } });
  for (const emp of emps.slice(0, 6)) {
    await prisma.attendance.upsert({
      where: { employeeId_date: { employeeId: emp.id, date: todayStr } },
      update: {},
      create: {
        branchId: emp.branchId,
        employeeId: emp.id,
        date: todayStr,
        status: 'PRESENT',
        hoursWorked: 6.5,
      },
    });
  }

  // SaaS Payments & Support Tickets
  const saasPayCount = await prisma.saasPayment.count();
  if (saasPayCount === 0) {
    await prisma.saasPayment.createMany({
      data: [
        { restaurantId: rest1.id, planName: 'PRO_MULTI_BRANCH', billingCycle: 'MONTHLY', amount: 4999, status: 'PAID', invoiceRef: 'SAAS-2026-001' },
        { restaurantId: rest2.id, planName: 'GROWTH', billingCycle: 'YEARLY', amount: 29990, status: 'PAID', invoiceRef: 'SAAS-2026-002' },
      ],
    });
    await prisma.supportTicket.create({
      data: {
        restaurantId: rest2.id,
        subject: 'Add 3rd Kitchen Printer Station',
        description: 'Need guidance mapping Dessert Station KOT routing on branch IND-01.',
        priority: 'MEDIUM',
        status: 'OPEN',
      },
    });
  }

  // Notifications
  const notifCount = await prisma.notification.count({ where: { restaurantId: rest1.id } });
  if (notifCount === 0) {
    await prisma.notification.createMany({
      data: [
        { restaurantId: rest1.id, branchId: branch1.id, targetRole: 'WAITER', title: 'Food Ready: Table T2', message: 'Order ORD-2026-502 (Dal Makhani + Paneer Tikka) is Ready to Serve!', type: 'KDS_READY' },
        { restaurantId: rest1.id, branchId: branch1.id, targetRole: 'OWNER', title: 'Low Stock Alert: Fresh Cream', message: 'Fresh Cream is at 950 ml (reorder threshold 1500 ml) & expires soon.', type: 'LOW_STOCK' },
      ],
    });
  }

  console.log('Seed completed cleanly! Owner email: owner@petalandplate.in | Password: password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
