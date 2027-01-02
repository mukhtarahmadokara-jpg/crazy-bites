import test from 'node:test';
import assert from 'node:assert/strict';
import { filterActiveProducts, isCategoryComingSoon } from './availability';
import { CATEGORIES, PRODUCTS } from '../data/menuData';

test('grocery and butter-desi-ghee are marked coming soon by default while other categories stay active', () => {
  assert.equal(isCategoryComingSoon('grocery'), true);
  assert.equal(isCategoryComingSoon('butter-desi-ghee'), true);
  assert.equal(isCategoryComingSoon('ready-to-eat'), false);
  assert.equal(isCategoryComingSoon('ready-to-cook'), false);
  assert.equal(isCategoryComingSoon('bakery'), false);
});

test('all coming-soon category data remains intact in menuData when hidden on storefront', () => {
  const groceryProducts = PRODUCTS.filter((p) => p.category === 'grocery');
  const butterGheeProducts = PRODUCTS.filter((p) => p.category === 'butter-desi-ghee');
  assert.ok(groceryProducts.length > 0, 'grocery products must remain in menuData');
  assert.ok(CATEGORIES.some((c) => c.slug === 'grocery'), 'grocery category must remain in menuData');
  assert.ok(butterGheeProducts.length > 0, 'butter-desi-ghee products must remain in menuData');
  assert.ok(CATEGORIES.some((c) => c.slug === 'butter-desi-ghee'), 'butter-desi-ghee category must remain in menuData');
});

test('filterActiveProducts hides coming-soon category items', () => {
  const active = filterActiveProducts(PRODUCTS);
  assert.equal(active.some((p) => p.category === 'grocery'), false);
  assert.equal(active.some((p) => p.category === 'butter-desi-ghee'), false);
  assert.ok(active.some((p) => p.category === 'ready-to-eat'));
  assert.ok(active.some((p) => p.category === 'ready-to-cook'));
  assert.ok(active.some((p) => p.category === 'bakery'));
});

test('flipping coming-soon flags to false immediately restores all products', () => {
  const allFlagsOff = {
    'ready-to-eat': false,
    'ready-to-cook': false,
    bakery: false,
    grocery: false,
    'butter-desi-ghee': false,
  };
  const active = filterActiveProducts(PRODUCTS, allFlagsOff);
  assert.equal(active.length, PRODUCTS.length);
  assert.ok(active.some((p) => p.category === 'grocery'));
  assert.ok(active.some((p) => p.category === 'butter-desi-ghee'));
});
