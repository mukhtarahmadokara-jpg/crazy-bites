import test from 'node:test';
import assert from 'node:assert/strict';
import { filterActiveProducts, isCategoryComingSoon } from './availability';
import { CATEGORIES, PRODUCTS } from '../data/menuData';

test('grocery is marked coming soon by default while other categories stay active', () => {
  assert.equal(isCategoryComingSoon('grocery'), true);
  assert.equal(isCategoryComingSoon('ready-to-eat'), false);
  assert.equal(isCategoryComingSoon('ready-to-cook'), false);
  assert.equal(isCategoryComingSoon('bakery'), false);
});

test('all grocery data remains intact in menuData when hidden on storefront', () => {
  const groceryProducts = PRODUCTS.filter((p) => p.category === 'grocery');
  assert.ok(groceryProducts.length > 0, 'grocery products must remain in menuData');
  assert.ok(CATEGORIES.some((c) => c.slug === 'grocery'), 'grocery category must remain in menuData');
});

test('filterActiveProducts hides grocery items when grocery is coming soon', () => {
  const active = filterActiveProducts(PRODUCTS);
  assert.equal(active.some((p) => p.category === 'grocery'), false);
  assert.ok(active.some((p) => p.category === 'ready-to-eat'));
  assert.ok(active.some((p) => p.category === 'ready-to-cook'));
  assert.ok(active.some((p) => p.category === 'bakery'));
});

test('flipping grocery flag to false immediately restores all grocery products', () => {
  const allFlagsOff = {
    'ready-to-eat': false,
    'ready-to-cook': false,
    bakery: false,
    grocery: false,
  };
  const active = filterActiveProducts(PRODUCTS, allFlagsOff);
  assert.equal(active.length, PRODUCTS.length);
  assert.ok(active.some((p) => p.category === 'grocery'));
});
