import test from 'node:test';
import assert from 'node:assert/strict';
import { getProductById, PRODUCTS } from '../data/menuData';
import { DELIVERY_AREAS } from '../data/storeConfig';
import {
  buildCartKey,
  calculateCartSummary,
  calculateItemUnitPrice,
  formatCartItemName,
} from './format';
import {
  createCartWhatsAppMessage,
  createSingleProductWhatsAppMessage,
} from './whatsapp';
import { CartItem } from '../types';

test('no product anywhere in the catalog has optional add-ons', () => {
  for (const product of PRODUCTS) {
    assert.deepEqual(product.addOns, [], `${product.id} should not have any add-ons`);
  }
});

test('all requested frozen products have exact 250g, 500g, and 1 KG weight options', () => {
  const expectedWeights = [
    { id: '250g', label: '250g', price: 350 },
    { id: '500g', label: '500g', price: 700 },
    { id: '1kg', label: '1 KG', price: 1400 },
  ];

  for (const id of [
    'frozen-chicken-nuggets',
    'frozen-chicken-fries',
    'frozen-seekh-kebab-pack',
    'frozen-chapli-kebab',
    'frozen-burger-patty',
    'frozen-kofte',
  ]) {
    const item = getProductById(id);
    assert.ok(item, `${id} should exist`);
    assert.equal(item.category, 'ready-to-cook');
    assert.equal(item.price, 350);
    assert.equal(item.serving, '250g Pack');
    assert.equal(item.compareAtPrice, undefined);
    assert.deepEqual(item.weightOptions, expectedWeights);
  }

  const shami = getProductById('frozen-shami-kebab')!;
  assert.equal(shami.price, 180);
  assert.equal(shami.serving, '6 Pieces');
  assert.deepEqual(shami.weightOptions, [
    { id: '6pcs', label: '6 Pieces', price: 180 },
    { id: '12pcs', label: '12 Pieces', price: 350 },
  ]);

  const shamiSingleMsg = createSingleProductWhatsAppMessage(
    shami,
    1,
    'Medium',
    undefined,
    shami.weightOptions[1]
  );
  assert.match(shamiSingleMsg, /Shami Kebab \(12 Pieces\)\* - Rs\. 350/);
  assert.match(shamiSingleMsg, /Pack: 12 Pieces/);
});

test('different nugget weights generate distinct cart keys and stay separate items', () => {
  const key250 = buildCartKey('frozen-chicken-nuggets', 'Mild', '', '250g');
  const key500 = buildCartKey('frozen-chicken-nuggets', 'Mild', '', '500g');
  const key1kg = buildCartKey('frozen-chicken-nuggets', 'Mild', '', '1kg');
  const key500Repeat = buildCartKey('frozen-chicken-nuggets', 'Mild', '', '500g');

  assert.notEqual(key250, key500);
  assert.notEqual(key500, key1kg);
  assert.notEqual(key250, key1kg);
  assert.equal(key500, key500Repeat);
});

test('cart item name and unit price respect selected weight and ignore any legacy add-ons', () => {
  const nuggets = getProductById('frozen-chicken-nuggets')!;
  const w500 = nuggets.weightOptions![1];
  const w1kg = nuggets.weightOptions![2];

  assert.equal(formatCartItemName(nuggets.name, w500), 'Chicken Nuggets (500g)');
  assert.equal(formatCartItemName(nuggets.name), 'Chicken Nuggets');

  const item500: CartItem = {
    cartKey: buildCartKey(nuggets.id, 'Mild', '', w500.id),
    productId: nuggets.id,
    quantity: 1,
    spiceLevel: 'Mild',
    selectedAddOns: [],
    selectedWeight: w500,
  };
  const item1kgLegacy: CartItem = {
    cartKey: buildCartKey(nuggets.id, 'Mild', '', w1kg.id),
    productId: nuggets.id,
    quantity: 2,
    spiceLevel: 'Mild',
    selectedAddOns: [{ id: 'dip', name: 'Garlic Mayo Dip', price: 80 }],
    selectedWeight: w1kg,
  };

  assert.equal(calculateItemUnitPrice(item500), 700);
  assert.equal(calculateItemUnitPrice(item1kgLegacy), 1400);

  const summary = calculateCartSummary([item500, item1kgLegacy]);
  assert.equal(summary.subtotal, 700 + 2 * 1400);
});

test('WhatsApp messages clearly include selected weight and price with no add-ons', () => {
  const nuggets = getProductById('frozen-chicken-nuggets')!;
  const w250 = nuggets.weightOptions![0];
  const w500 = nuggets.weightOptions![1];

  const singleMsg = createSingleProductWhatsAppMessage(nuggets, 1, 'Mild', undefined, w500);
  assert.match(singleMsg, /Chicken Nuggets \(500g\)\* - Rs\. 700/);
  assert.match(singleMsg, /Weight: 500g/);
  assert.doesNotMatch(singleMsg, /Add-ons:/i);

  const cartItems: CartItem[] = [
    {
      cartKey: buildCartKey(nuggets.id, 'Mild', '', w250.id),
      productId: nuggets.id,
      quantity: 1,
      spiceLevel: 'Mild',
      selectedAddOns: [{ id: 'ice-pack', name: 'Extra Insulated Cold Pack', price: 60 }],
      selectedWeight: w250,
    },
    {
      cartKey: buildCartKey(nuggets.id, 'Mild', '', w500.id),
      productId: nuggets.id,
      quantity: 1,
      spiceLevel: 'Mild',
      selectedAddOns: [],
      selectedWeight: w500,
    },
  ];
  const cartMsg = createCartWhatsAppMessage(cartItems);
  assert.ok(cartMsg.includes('🛒 New Order - Chaska Bites'), cartMsg);
  assert.ok(cartMsg.includes('📦 Order Items:'), cartMsg);
  assert.ok(cartMsg.includes('• Chicken Nuggets (250g) x 1 = Rs. 350'), cartMsg);
  assert.ok(cartMsg.includes('• Chicken Nuggets (500g) x 1 = Rs. 700'), cartMsg);
  assert.ok(cartMsg.includes('Subtotal: Rs. 1,050'), cartMsg);
  assert.ok(cartMsg.includes('Delivery: Rs. 100'), cartMsg);
  assert.ok(cartMsg.includes('💰 Grand Total: Rs. 1,150'), cartMsg);
  assert.ok(cartMsg.includes('💳 Payment Method: Cash on Delivery'), cartMsg);
  assert.doesNotMatch(cartMsg, /Add-ons:/i);
  assert.doesNotMatch(cartMsg, /Extra Insulated Cold Pack/i);
});

test('Burger prices in Ready to Eat category match requested prices', () => {
  const shami = getProductById('shami-kebab-egg-burger');
  assert.ok(shami, 'shami-kebab-egg-burger should exist');
  assert.equal(shami.category, 'ready-to-eat');
  assert.equal(shami.subCategory, 'Burgers');
  assert.equal(shami.name, 'Shami Kebab & Egg Burger');
  assert.equal(shami.price, 250);
  assert.equal(shami.image, '/src/assets/images/shami_egg_burger_1798229165882.jpg');

  const doublePatty = getProductById('double-patty-burger');
  assert.ok(doublePatty, 'double-patty-burger should exist');
  assert.equal(doublePatty.price, 550);

  const singlePatty = getProductById('single-patty-burger');
  assert.ok(singlePatty, 'single-patty-burger should exist');
  assert.equal(singlePatty.price, 380);
});

test('DELIVERY_AREAS includes all requested surrounding areas with no duplicates', () => {
  const requested = [
    'Sirki Mohalla',
    'Madbura Road',
    'Chungi Number 6',
    'Chungi Number 7',
    'Dipalpur Chowk',
    'Kot Nihal Singh',
    'Muzaffar Colony',
    'Chak Number 5/4-L',
    'Kot Jan Muhammad',
    'Nehar Wala Pul',
    'Faisal Mehmood Colony',
    'Benazir Road',
    'M.A Jinnah Road',
  ];

  for (const area of requested) {
    assert.ok(DELIVERY_AREAS.includes(area), `${area} should be in DELIVERY_AREAS`);
  }
  assert.equal(new Set(DELIVERY_AREAS).size, DELIVERY_AREAS.length);
  assert.equal(DELIVERY_AREAS[DELIVERY_AREAS.length - 1], 'Other Nearby Area');
});

test('Seekh Kabab and Chapli Kabab are Rs. 350 with Raita & Salad included', () => {
  const seekh = getProductById('chicken-seekh-kebab')!;
  const chapli = getProductById('chapli-kebab')!;

  assert.equal(seekh.serving, '3 Skewers · Serves 1–2');
  for (const [product, expectedCartName] of [
    [seekh, 'Seekh Kabab (with Raita & Salad)'],
    [chapli, 'Chapli Kabab (with Raita & Salad)'],
  ] as const) {
    assert.equal(product.category, 'ready-to-eat');
    assert.equal(product.price, 350);
    assert.deepEqual(product.addOns, []);
    assert.match(product.description, /Served with Raita and Salad \(included in price\)\./);
    assert.equal(
      formatCartItemName(product.name, undefined, product.cartDisplayName),
      expectedCartName
    );
    const singleMsg = createSingleProductWhatsAppMessage(product, 1, 'Medium');
    assert.ok(singleMsg.includes(`*1x ${expectedCartName}* - Rs. 350`), singleMsg);
    assert.doesNotMatch(singleMsg, /Add-ons:/i);
  }

  const cartItems: CartItem[] = [
    {
      cartKey: buildCartKey(seekh.id, 'Medium'),
      productId: seekh.id,
      quantity: 1,
      spiceLevel: 'Medium',
      selectedAddOns: [],
    },
    {
      cartKey: buildCartKey(chapli.id, 'Medium'),
      productId: chapli.id,
      quantity: 1,
      spiceLevel: 'Medium',
      selectedAddOns: [],
    },
  ];
  const cartMsg = createCartWhatsAppMessage(cartItems);
  assert.ok(cartMsg.includes('• Seekh Kabab (with Raita & Salad) x 1 = Rs. 350'), cartMsg);
  assert.ok(cartMsg.includes('• Chapli Kabab (with Raita & Salad) x 1 = Rs. 350'), cartMsg);
  assert.ok(cartMsg.includes('Subtotal: Rs. 700'), cartMsg);
});

test('every product has an explicit inStock boolean with only Biryani marked out of stock', () => {
  assert.ok(PRODUCTS.length > 0);
  for (const product of PRODUCTS) {
    assert.strictEqual(
      typeof product.inStock,
      'boolean',
      `${product.id} must have a boolean inStock setting`
    );
    const expected = product.id !== 'chicken-biryani';
    assert.strictEqual(
      product.inStock,
      expected,
      `${product.id} should have inStock=${expected}`
    );
  }
});

test('Cake Rusk, Biscuits, and Fruit Cake have exact 250g/500g/1 KG options defaulting to 250g', () => {
  const cakeRusk = getProductById('classic-cake-rusk')!;
  const biscuits = getProductById('butter-jeera-biscuits')!;
  const fruitCake = getProductById('rich-fruit-cake')!;

  const expectedRuskBiscuits = [
    { id: '250g', label: '250g', price: 245 },
    { id: '500g', label: '500g', price: 490 },
    { id: '1kg', label: '1 KG', price: 950 },
  ];
  const expectedFruitCake = [
    { id: '250g', label: '250g', price: 245 },
    { id: '500g', label: '500g', price: 490 },
    { id: '1kg', label: '1 KG', price: 900 },
  ];

  for (const item of [cakeRusk, biscuits, fruitCake]) {
    assert.equal(item.category, 'bakery');
    assert.equal(item.price, 245);
    assert.equal(item.serving, '250g Pack');
  }
  assert.deepEqual(cakeRusk.weightOptions, expectedRuskBiscuits);
  assert.deepEqual(biscuits.weightOptions, expectedRuskBiscuits);
  assert.deepEqual(fruitCake.weightOptions, expectedFruitCake);

  const items: CartItem[] = [
    {
      cartKey: buildCartKey(cakeRusk.id, 'Standard', '', '250g'),
      productId: cakeRusk.id,
      quantity: 1,
      spiceLevel: 'Standard',
      selectedAddOns: [],
      selectedWeight: cakeRusk.weightOptions![0],
    },
    {
      cartKey: buildCartKey(biscuits.id, 'Standard', '', '500g'),
      productId: biscuits.id,
      quantity: 1,
      spiceLevel: 'Standard',
      selectedAddOns: [],
      selectedWeight: biscuits.weightOptions![1],
    },
    {
      cartKey: buildCartKey(fruitCake.id, 'Standard', '', '1kg'),
      productId: fruitCake.id,
      quantity: 1,
      spiceLevel: 'Standard',
      selectedAddOns: [],
      selectedWeight: fruitCake.weightOptions![2],
    },
  ];

  const summary = calculateCartSummary(items);
  assert.equal(summary.subtotal, 245 + 490 + 900);

  const msg = createCartWhatsAppMessage(items);
  assert.ok(msg.includes('• Cake Rusk (250g) x 1 = Rs. 245'), msg);
  assert.ok(msg.includes('• Biscuits (500g) x 1 = Rs. 490'), msg);
  assert.ok(msg.includes('• Fruit Cake (1 KG) x 1 = Rs. 900'), msg);
});

test('updated product prices and variants for Qorma, Kofta, Karahi Gosht, Achar Gosht, and Cheeses', () => {
  const qorma = getProductById('qorma') || getProductById('korma')!;
  assert.equal(qorma.price, 699);
  assert.deepEqual(qorma.weightOptions, [
    { id: '500g', label: '500g', price: 699 },
    { id: '1kg', label: '1 KG', price: 1399 },
  ]);

  const kofta = getProductById('kofta')!;
  assert.equal(kofta.price, 700);
  assert.deepEqual(kofta.weightOptions, [
    { id: '6pcs', label: '6 Pieces', price: 700 },
    { id: '12pcs', label: '12 Pieces', price: 1500 },
  ]);

  const karahi = getProductById('karahi-gosht') || getProductById('chicken-karahi')!;
  assert.equal(karahi.price, 799);
  assert.deepEqual(karahi.weightOptions, [
    { id: '500g', label: '500g', price: 799 },
    { id: '1kg', label: '1 KG', price: 1599 },
  ]);

  const achar = getProductById('achar-gosht')!;
  assert.equal(achar.price, 800);
  assert.deepEqual(achar.weightOptions, [
    { id: '500g', label: '500g', price: 800 },
    { id: '1kg', label: '1 KG', price: 1600 },
  ]);

  const mozzarella = getProductById('mozzarella-cheese')!;
  assert.equal(mozzarella.price, 440);
  assert.deepEqual(mozzarella.weightOptions, [
    { id: '250g', label: '250g', price: 440 },
    { id: '500g', label: '500g', price: 880 },
    { id: '1kg', label: '1 KG', price: 1650 },
  ]);

  const cheddar = getProductById('cheddar-cheese')!;
  assert.equal(cheddar.price, 440);
  assert.deepEqual(cheddar.weightOptions, [
    { id: '250g', label: '250g', price: 440 },
    { id: '500g', label: '500g', price: 880 },
    { id: '1kg', label: '1 KG', price: 1650 },
  ]);
});
