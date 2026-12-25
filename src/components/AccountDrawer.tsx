import React, { useEffect, useState } from 'react';
import { X, User, Package, Heart, RotateCcw, Lock } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { DELIVERY_AREAS } from '../data/storeConfig';
import { formatPrice } from '../utils/format';

export const AccountDrawer: React.FC = () => {
  const {
    isAccountDrawerOpen,
    setAccountDrawerOpen,
    profile,
    updateProfile,
    orders,
    reorder,
    wishlist,
    navigate,
  } = useStore();

  const [tab, setTab] = useState<'profile' | 'orders'>('profile');
  const [form, setForm] = useState(profile);

  useEffect(() => {
    setForm(profile);
  }, [profile, isAccountDrawerOpen]);

  if (!isAccountDrawerOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile(form);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/50 backdrop-blur-xs"
      onClick={() => setAccountDrawerOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Customer account"
    >
      <aside
        className="w-full max-w-md bg-[#FBF9F5] h-full shadow-2xl flex flex-col border-l border-[#E6DFD3] animate-fade-rise"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-white border-b border-[#E6DFD3] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#0F172A] text-white flex items-center justify-center">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                {profile.fullName || 'Guest Account'}
              </h2>
              <p className="text-xs text-[#52525B]">Saved locally for faster checkout</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAccountDrawerOpen(false)}
            aria-label="Close account"
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[#F3EFE8] text-[#111827] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented tabs */}
        <div className="px-6 pt-4 pb-2">
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#F3EFE8] rounded-lg">
            <button
              type="button"
              onClick={() => setTab('profile')}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                tab === 'profile' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#52525B] hover:text-[#111827]'
              }`}
            >
              Delivery Details
            </button>
            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                tab === 'orders' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#52525B] hover:text-[#111827]'
              }`}
            >
              Order History ({orders.length})
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {tab === 'profile' ? (
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#111827] mb-1.5">Full Name</label>
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="e.g., Ali Hassan"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#E6DFD3] text-sm focus:outline-none focus:border-[#0F172A]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111827] mb-1.5">Phone / WhatsApp</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+92 300 0000000"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#E6DFD3] text-sm focus:outline-none focus:border-[#0F172A]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111827] mb-1.5">Email (optional)</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#E6DFD3] text-sm focus:outline-none focus:border-[#0F172A]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111827] mb-1.5">Delivery Area</label>
                <select
                  value={form.area}
                  onChange={(e) => setForm({ ...form, area: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#E6DFD3] text-sm focus:outline-none focus:border-[#0F172A]"
                >
                  {DELIVERY_AREAS.map((area) => (
                    <option key={area} value={area}>
                      {area}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111827] mb-1.5">Street Address</label>
                <textarea
                  rows={3}
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="House / Flat #, Street, Landmark"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#E6DFD3] text-sm focus:outline-none focus:border-[#0F172A] resize-none"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-lg bg-[#0F172A] hover:bg-[#C2271D] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Save Details
              </button>

              <button
                type="button"
                onClick={() => navigate('/wishlist')}
                className="w-full py-2.5 px-4 rounded-lg bg-white border border-[#E6DFD3] text-sm font-medium text-[#111827] hover:bg-[#F3EFE8] flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Heart className="w-4 h-4 text-[#C2271D]" />
                View Saved Favorites ({wishlist.length})
              </button>

              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="w-full py-2.5 px-4 rounded-lg bg-[#FFF6EC] border border-[#FED7AA] text-sm font-semibold text-[#EA580C] hover:bg-[#FFEDD5] flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                Store Admin Panel
              </button>
            </form>
          ) : orders.length === 0 ? (
            <div className="py-12 text-center">
              <div className="w-14 h-14 rounded-full bg-[#F3EFE8] flex items-center justify-center mx-auto mb-3">
                <Package className="w-6 h-6 text-[#52525B]" />
              </div>
              <p className="text-sm font-semibold text-[#0F172A] mb-1">No past orders yet</p>
              <p className="text-xs text-[#52525B] mb-5">Orders placed at checkout will appear here for easy reordering.</p>
              <button
                type="button"
                onClick={() => navigate('/menu')}
                className="px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold cursor-pointer"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <ul className="space-y-3">
              {orders.map((order) => (
                <li
                  key={order.id}
                  className="p-4 rounded-xl bg-white border border-[#E6DFD3] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#0F172A] tabular-nums">{order.id}</span>
                    <span className="text-xs text-[#52525B]">
                      {new Date(order.createdAt).toLocaleDateString('en-PK', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                  <p className="text-xs text-[#52525B]">
                    {order.items.reduce((s, i) => s + i.quantity, 0)} items · {order.customer.area}
                  </p>
                  <div className="pt-2 border-t border-[#F3EFE8] flex items-center justify-between">
                    <span className="text-sm font-bold text-[#0F172A] tabular-nums">{formatPrice(order.total)}</span>
                    <button
                      type="button"
                      onClick={() => reorder(order)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2271D] hover:text-[#9F1F17] cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reorder
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
};
