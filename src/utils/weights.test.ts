import test from 'node:test';
import assert from 'node:assert/strict';
import { getProductById } from '../data/menuData';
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
    [],
    undefined,
    shami.weightOptions[1]
  );
  assert.match(shamiSingleMsg, /Shami Kebab \(12 Pieces\)\* - Rs\. 350/);
  assert.match(shamiSingleMsg, /Pack: 12 Pieces/);
});

test('different nugget weights generate distinct cart keys and stay separate items', () => {
  const key250 = buildCartKey('frozen-chicken-nuggets', 'Mild', [], '', '250g');
  const key500 = buildCartKey('frozen-chicken-nuggets', 'Mild', [], '', '500g');
  const key1kg = buildCartKey('frozen-chicken-nuggets', 'Mild', [], '', '1kg');
  const key500Repeat = buildCartKey('frozen-chicken-nuggets', 'Mild', [], '', '500g');

  assert.notEqual(key250, key500);
  assert.notEqual(key500, key1kg);
  assert.notEqual(key250, key1kg);
  assert.equal(key500, key500Repeat);
});

test('cart item name and unit price respect selected weight and fallback safely', () => {
  const nuggets = getProductById('frozen-chicken-nuggets')!;
  const w500 = nuggets.weightOptions![1];
  const w1kg = nuggets.weightOptions![2];

  assert.equal(formatCartItemName(nuggets.name, w500), 'Chicken Nuggets (500g)');
  assert.equal(formatCartItemName(nuggets.name), 'Chicken Nuggets');

  const item500: CartItem = {
    cartKey: buildCartKey(nuggets.id, 'Mild', [], '', w500.id),
    productId: nuggets.id,
    quantity: 1,
    spiceLevel: 'Mild',
    selectedAddOns: [],
    selectedWeight: w500,
  };
  const item1kg: CartItem = {
    cartKey: buildCartKey(nuggets.id, 'Mild', [], '', w1kg.id),
    productId: nuggets.id,
    quantity: 2,
    spiceLevel: 'Mild',
    selectedAddOns: [{ id: 'dip', name: 'Garlic Mayo Dip', price: 80 }],
    selectedWeight: w1kg,
  };

  assert.equal(calculateItemUnitPrice(item500), 700);
  assert.equal(calculateItemUnitPrice(item1kg), 1480);

  const summary = calculateCartSummary([item500, item1kg]);
  assert.equal(summary.subtotal, 700 + 2 * 1480);
});

test('WhatsApp messages clearly include selected weight and price', () => {
  const nuggets = getProductById('frozen-chicken-nuggets')!;
  const w250 = nuggets.weightOptions![0];
  const w500 = nuggets.weightOptions![1];

  const singleMsg = createSingleProductWhatsAppMessage(nuggets, 1, 'Mild', [], undefined, w500);
  assert.match(singleMsg, /Chicken Nuggets \(500g\)\* - Rs\. 700/);
  assert.match(singleMsg, /Weight: 500g/);

  const cartItems: CartItem[] = [
    {
      cartKey: buildCartKey(nuggets.id, 'Mild', [], '', w250.id),
      productId: nuggets.id,
      quantity: 1,
      spiceLevel: 'Mild',
      selectedAddOns: [],
      selectedWeight: w250,
    },
    {
      cartKey: buildCartKey(nuggets.id, 'Mild', [], '', w500.id),
      productId: nuggets.id,
      quantity: 1,
      spiceLevel: 'Mild',
      selectedAddOns: [],
      selectedWeight: w500,
    },
  ];
  const cartMsg = createCartWhatsAppMessage(cartItems);
  assert.match(cartMsg, /1\. \*1x Chicken Nuggets \(250g\)\* - Rs\. 350/);
  assert.match(cartMsg, /2\. \*1x Chicken Nuggets \(500g\)\* - Rs\. 700/);
  assert.match(cartMsg, /Subtotal: Rs\. 1,050/);
});

test('Shami Kebab & Egg Burger is listed in Ready to Eat Burgers', () => {
  const burger = getProductById('shami-kebab-egg-burger');
  assert.ok(burger, 'shami-kebab-egg-burger should exist');
  assert.equal(burger.category, 'ready-to-eat');
  assert.equal(burger.subCategory, 'Burgers');
  assert.equal(burger.name, 'Shami Kebab & Egg Burger');
  assert.equal(burger.price, 250);
  assert.equal(burger.image, '/src/assets/images/shami_egg_burger_1798229165882.jpg');
});
