require('dotenv').config();
const { PrismaClient } = require('../generated/client');
const { faker } = require('@faker-js/faker');

const prisma = new PrismaClient();
faker.seed(7); // same data every run

// ───────────── helpers ─────────────
const NOW = new Date();
const pick = (arr) => faker.helpers.arrayElement(arr);
const sample = (arr, n) => faker.helpers.arrayElements(arr, n);
const range = (n) => Array.from({ length: n }, (_, i) => i + 1);
const r2 = (n) => Math.round(n * 100) / 100;
const money = (min, max) => r2(faker.number.float({ min, max }));
const int = (min, max) => faker.number.int({ min, max });
const chance = (p) => faker.number.float({ min: 0, max: 1 }) < p;
const addDays = (d, n) => new Date(d.getTime() + n * 86400000);
const cap = (d) => (d > NOW ? NOW : d);
const weighted = (pairs) =>
  faker.helpers.weightedArrayElement(pairs.map(([value, weight]) => ({ value, weight })));
const groupBy = (arr, key) =>
  arr.reduce((m, x) => {
    if (x[key] != null) (m.get(x[key]) ?? m.set(x[key], []).get(x[key])).push(x);
    return m;
  }, new Map());

async function insert(model, rows) {
  for (let i = 0; i < rows.length; i += 1000) {
    await prisma[model].createMany({ data: rows.slice(i, i + 1000) });
  }
  console.log(`  ✓ ${model.padEnd(18)} ${rows.length}`);
}

const TABLES = [
  'return_requests', 'reviews', 'shipments', 'carriers', 'payments', 'order_items',
  'orders', 'coupons', 'wishlists', 'cart_items', 'carts', 'inventory', 'warehouses',
  'product_tags', 'tags', 'product_variants', 'products', 'sellers', 'brands',
  'categories', 'addresses', 'users',
];
const TABLES_WITH_ID = TABLES.filter((t) => !['product_tags', 'wishlists'].includes(t));

// ───────────── static reference data ─────────────
const CITIES = [
  ['Delhi', 'Delhi'], ['Noida', 'Uttar Pradesh'], ['Gurugram', 'Haryana'], ['Mumbai', 'Maharashtra'],
  ['Pune', 'Maharashtra'], ['Bengaluru', 'Karnataka'], ['Hyderabad', 'Telangana'], ['Chennai', 'Tamil Nadu'],
  ['Kolkata', 'West Bengal'], ['Jaipur', 'Rajasthan'], ['Lucknow', 'Uttar Pradesh'], ['Ahmedabad', 'Gujarat'],
];
const TOP_CATEGORIES = ['Electronics', 'Fashion', 'Home & Kitchen', 'Beauty', 'Sports & Outdoors', 'Books'];
const TAGS = ['new-arrival', 'bestseller', 'eco-friendly', 'premium', 'budget', 'limited-edition', 'handmade', 'imported', 'organic', 'wireless', 'waterproof', 'lightweight', 'gift', 'trending', 'clearance', 'festive', 'durable', 'compact', 'smart', 'vegan', 'unisex', 'combo', 'seasonal', 'warranty'];
const CARRIERS = ['BlueDart', 'Delhivery', 'DTDC', 'Ecom Express', 'XpressBees'];
const SIZES = ['S', 'M', 'L', 'XL', 'One Size'];
const RETURN_REASONS = ['Defective product', 'Wrong item received', 'Size does not fit', 'Not as described', 'Changed my mind', 'Arrived damaged'];

// ───────────── main ─────────────
async function main() {
  console.log('Resetting tables...');
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${TABLES.join(', ')} RESTART IDENTITY CASCADE`);

  console.log('Seeding...');

  // Users & addresses
  const users = range(300).map((id) => ({
    id,
    email: `user${id}@shopnest.test`,
    first_name: faker.person.firstName(),
    last_name: faker.person.lastName(),
    phone: '9' + faker.string.numeric(9),
    role: id <= 3 ? 'ADMIN' : id <= 8 ? 'SUPPORT' : 'CUSTOMER',
    is_active: chance(0.97),
    referred_by_id: id > 20 && chance(0.2) ? int(9, id - 1) : null,
    created_at: faker.date.past({ years: 3 }),
  }));
  await insert('user', users);
  const customers = users.filter((u) => u.role === 'CUSTOMER');

  const addresses = [];
  users.forEach((u) => {
    const n = int(1, 3);
    for (let k = 0; k < n; k++) {
      const [city, state] = pick(CITIES);
      addresses.push({
        id: addresses.length + 1, user_id: u.id, type: pick(['HOME', 'WORK']),
        line1: faker.location.streetAddress(), city, state,
        postal_code: faker.string.numeric(6), country: 'India', is_default: k === 0,
      });
    }
  });
  await insert('address', addresses);
  const addrByUser = groupBy(addresses, 'user_id');

  // Category tree: 6 top → 3 sub each → 3 leaf each
  const categories = [];
  const leafIds = [];
  const addCat = (name, parent_id) => {
    const id = categories.length + 1;
    categories.push({ id, parent_id, name, slug: `category-${id}` });
    return id;
  };
  TOP_CATEGORIES.forEach((top) => {
    const t = addCat(top, null);
    for (let s = 0; s < 3; s++) {
      const sub = addCat(`${top} / ${faker.commerce.department()}`, t);
      for (let l = 0; l < 3; l++) leafIds.push(addCat(faker.commerce.product(), sub));
    }
  });
  await insert('category', categories);

  // Brands, sellers
  const brands = range(20).map((id) => ({ id, name: `${faker.company.name()} ${id}`, country: pick(['India', 'USA', 'Japan', 'Germany', 'China', 'South Korea']) }));
  await insert('brand', brands);

  const sellers = range(25).map((id) => ({
    id, name: faker.company.name() + ' Traders', email: `seller${id}@market.test`,
    city: pick(CITIES)[0], rating: r2(faker.number.float({ min: 2.5, max: 5 }) * 10) / 10 > 5 ? 5 : Math.round(faker.number.float({ min: 2.5, max: 5 }) * 10) / 10,
    joined_at: faker.date.past({ years: 5 }),
  }));
  await insert('seller', sellers);

  // Products & variants
  const products = range(400).map((id) => ({
    id, seller_id: pick(sellers).id, brand_id: pick(brands).id, category_id: pick(leafIds),
    name: faker.commerce.productName(), description: faker.commerce.productDescription(),
    base_price: money(199, 59999), is_active: chance(0.93), created_at: faker.date.past({ years: 3 }),
  }));
  await insert('product', products);

  const variants = [];
  products.forEach((p) => {
    const n = int(1, 4);
    for (let k = 0; k < n; k++) {
      const id = variants.length + 1;
      variants.push({
        id, product_id: p.id, sku: `SKU-${String(id).padStart(6, '0')}`,
        color: faker.color.human(), size: pick(SIZES),
        price: r2(Number(p.base_price) * faker.number.float({ min: 0.9, max: 1.3 })),
        weight_grams: int(100, 5000),
      });
    }
  });
  await insert('productVariant', variants);
  const variantById = new Map(variants.map((v) => [v.id, v]));

  const tags = TAGS.map((name, i) => ({ id: i + 1, name }));
  await insert('tag', tags);
  const productTags = products.flatMap((p) => sample(tags, int(1, 4)).map((t) => ({ product_id: p.id, tag_id: t.id })));
  await insert('productTag', productTags);

  // Warehouses & inventory
  const warehouses = ['Delhi', 'Mumbai', 'Bengaluru', 'Kolkata', 'Hyderabad'].map((city, i) => ({
    id: i + 1, name: `${city} Fulfilment Centre`, city, state: CITIES.find((c) => c[0] === city)[1],
  }));
  await insert('warehouse', warehouses);

  const inventory = [];
  variants.forEach((v) =>
    sample(warehouses, int(1, 3)).forEach((w) =>
      inventory.push({ id: inventory.length + 1, variant_id: v.id, warehouse_id: w.id, quantity: int(0, 500), reorder_level: 20 }),
    ),
  );
  await insert('inventory', inventory);

  // Coupons, carriers
  const coupons = range(15).map((id) => {
    const percent = chance(0.6);
    const valid_from = faker.date.past({ years: 1 });
    return {
      id, code: `OFFER${id * 5}`, discount_type: percent ? 'PERCENT' : 'FLAT',
      discount_value: percent ? int(5, 30) : int(100, 1000), min_order_amount: int(500, 3000),
      max_uses: int(100, 5000), valid_from, valid_to: addDays(valid_from, int(30, 400)), is_active: chance(0.8),
    };
  });
  await insert('coupon', coupons);

  const carriers = CARRIERS.map((name, i) => ({ id: i + 1, name }));
  await insert('carrier', carriers);

  // Orders (+ items, payments, shipments, reviews, returns)
  const orders = [], orderItems = [], payments = [], shipments = [], reviews = [], returns = [];
  const reviewed = new Set();

  for (let id = 1; id <= 3000; id++) {
    const user = pick(customers);
    const addrs = addrByUser.get(user.id);
    const shipping = pick(addrs);
    const billing = chance(0.7) ? shipping : pick(addrs);
    const placed_at = faker.date.between({ from: addDays(NOW, -540), to: NOW });
    const status = weighted([['DELIVERED', 55], ['SHIPPED', 8], ['PROCESSING', 6], ['CONFIRMED', 5], ['PENDING', 5], ['CANCELLED', 12], ['RETURNED', 9]]);

    const lines = sample(variants, int(1, 5)).map((v) => {
      const quantity = int(1, 4);
      const unit_price = Number(v.price);
      const discount_amount = chance(0.3) ? r2(unit_price * quantity * faker.number.float({ min: 0.05, max: 0.15 })) : 0;
      return { v, quantity, unit_price, discount_amount };
    });
    const subtotal = r2(lines.reduce((s, l) => s + l.unit_price * l.quantity - l.discount_amount, 0));

    let coupon = null, couponDiscount = 0;
    if (chance(0.25)) {
      coupon = pick(coupons);
      if (subtotal >= coupon.min_order_amount) {
        couponDiscount = coupon.discount_type === 'PERCENT' ? r2((subtotal * coupon.discount_value) / 100) : Math.min(coupon.discount_value, subtotal);
      } else coupon = null;
    }
    const shipping_fee = subtotal >= 999 ? 0 : 49;
    const tax_amount = r2((subtotal - couponDiscount) * 0.18);
    const total_amount = r2(subtotal - couponDiscount + shipping_fee + tax_amount);

    orders.push({
      id, user_id: user.id, shipping_address_id: shipping.id, billing_address_id: billing.id,
      coupon_id: coupon ? coupon.id : null, status, subtotal, discount_amount: couponDiscount,
      shipping_fee, tax_amount, total_amount, placed_at,
    });

    const items = lines.map((l) => {
      const item = { id: orderItems.length + 1, order_id: id, variant_id: l.v.id, quantity: l.quantity, unit_price: l.unit_price, discount_amount: l.discount_amount };
      orderItems.push(item);
      return item;
    });

    // payment
    const method = weighted([['UPI', 35], ['CARD', 30], ['NET_BANKING', 10], ['WALLET', 10], ['COD', 15]]);
    let pStatus;
    if (status === 'CANCELLED') pStatus = chance(0.5) ? 'REFUNDED' : 'FAILED';
    else if (status === 'RETURNED') pStatus = 'REFUNDED';
    else if (status === 'PENDING') pStatus = 'PENDING';
    else pStatus = method === 'COD' && status !== 'DELIVERED' ? 'PENDING' : 'PAID';
    payments.push({
      id, order_id: id, method, status: pStatus, amount: total_amount,
      transaction_ref: `TXN-${String(id).padStart(8, '0')}`,
      paid_at: pStatus === 'PAID' || pStatus === 'REFUNDED' ? placed_at : null,
    });

    // shipment
    if (['SHIPPED', 'DELIVERED', 'RETURNED'].includes(status)) {
      const shipped_at = cap(addDays(placed_at, int(1, 2)));
      const done = status !== 'SHIPPED';
      shipments.push({
        id: shipments.length + 1, order_id: id, warehouse_id: pick(warehouses).id, carrier_id: pick(carriers).id,
        tracking_number: `TRK${String(id).padStart(9, '0')}`,
        status: status === 'SHIPPED' ? pick(['IN_TRANSIT', 'OUT_FOR_DELIVERY']) : status,
        shipped_at, delivered_at: done ? cap(addDays(shipped_at, int(2, 7))) : null,
      });
    }

    // reviews (delivered only, one per user+product)
    if (status === 'DELIVERED') {
      items.forEach((it) => {
        const productId = variantById.get(it.variant_id).product_id;
        const key = `${user.id}-${productId}`;
        if (chance(0.3) && !reviewed.has(key)) {
          reviewed.add(key);
          reviews.push({
            id: reviews.length + 1, user_id: user.id, product_id: productId, order_item_id: it.id,
            rating: weighted([[5, 40], [4, 30], [3, 15], [2, 8], [1, 7]]),
            title: faker.lorem.words(int(2, 5)), body: faker.lorem.sentences(int(1, 3)),
            created_at: cap(addDays(placed_at, int(7, 30))),
          });
        }
      });
    }

    // returns
    const maybeReturn = (it) =>
      returns.push({
        id: returns.length + 1, order_item_id: it.id, reason: pick(RETURN_REASONS),
        status: weighted([['REFUNDED', 55], ['APPROVED', 20], ['REQUESTED', 15], ['REJECTED', 10]]),
        refund_amount: r2(it.unit_price * it.quantity - it.discount_amount), requested_at: cap(addDays(placed_at, int(5, 20))),
      });
    if (status === 'RETURNED') maybeReturn(items[0]);
    else if (status === 'DELIVERED') items.forEach((it) => chance(0.03) && maybeReturn(it));
  }

  await insert('order', orders);
  await insert('orderItem', orderItems);
  await insert('payment', payments);
  await insert('shipment', shipments);
  await insert('review', reviews);
  await insert('returnRequest', returns);

  // Wishlists & carts
  const wishSeen = new Set();
  const wishlists = [];
  while (wishlists.length < 1500) {
    const u = pick(customers).id, p = pick(products).id;
    if (!wishSeen.has(`${u}-${p}`)) {
      wishSeen.add(`${u}-${p}`);
      wishlists.push({ user_id: u, product_id: p, added_at: faker.date.past({ years: 1 }) });
    }
  }
  await insert('wishlist', wishlists);

  const carts = sample(customers, 150).map((u, i) => ({ id: i + 1, user_id: u.id, created_at: faker.date.recent({ days: 60 }) }));
  await insert('cart', carts);
  const cartItems = carts.flatMap((c) =>
    sample(variants, int(1, 4)).map((v) => ({ cart_id: c.id, variant_id: v.id, quantity: int(1, 3) })),
  ).map((x, i) => ({ id: i + 1, ...x }));
  await insert('cartItem', cartItems);

  // keep auto-increment sequences in sync with the explicit ids we inserted
  for (const t of TABLES_WITH_ID) {
    await prisma.$executeRawUnsafe(`SELECT setval(pg_get_serial_sequence('${t}', 'id'), COALESCE((SELECT MAX(id) FROM ${t}), 1))`);
  }
  console.log('Done ✅');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
