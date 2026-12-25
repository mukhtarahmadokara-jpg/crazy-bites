import React, { useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { STORE_CONFIG } from '../data/storeConfig';
import { buildWhatsAppUrl, createGeneralWhatsAppMessage } from '../utils/whatsapp';
import { useStore } from '../context/StoreContext';

export const ContactPage: React.FC = () => {
  const { showToast } = useStore();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('General Inquiry');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const waHref = buildWhatsAppUrl(createGeneralWhatsAppMessage());

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !message.trim()) {
      showToast('Please fill in your name, phone number, and message', 'error');
      return;
    }
    setSubmitted(true);
    showToast('Message received! We will respond shortly.');
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
      <div className="max-w-2xl mb-12">
        <p className="text-xs font-semibold text-[#C2271D] mb-2">Get in Touch</p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#0F172A] mb-3">
          Contact Chaska Bites
        </h1>
        <p className="text-base text-[#52525B] leading-relaxed">
          Questions about delivery zones, large family karahi packs, office lunch catering, or feedback on a recent order? Reach our kitchen team directly.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Contact Details */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 rounded-2xl bg-white border border-[#E6DFD3] space-y-5">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-[#C2271D]/10 text-[#C2271D] flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#0F172A]">Kitchen Address</h2>
                <p className="text-sm text-[#52525B] mt-0.5">
                  {STORE_CONFIG.address.street}
                  <br />
                  {STORE_CONFIG.address.city}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-[#15803D]/10 text-[#15803D] flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#0F172A]">Phone &amp; WhatsApp</h2>
                <p className="text-sm text-[#52525B] mt-0.5 tabular-nums">{STORE_CONFIG.displayPhone}</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-[#D95F18]/10 text-[#D95F18] flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#0F172A]">Email</h2>
                <p className="text-sm text-[#52525B] mt-0.5">{STORE_CONFIG.email}</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-[#0F172A]/10 text-[#0F172A] flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#0F172A]">Opening Hours</h2>
                <p className="text-sm text-[#52525B] mt-0.5">
                  Mon–Fri: {STORE_CONFIG.hours.weekdays}
                  <br />
                  Sat–Sun: {STORE_CONFIG.hours.weekends}
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-[#0F172A] text-white space-y-3">
            <h2 className="font-display text-xl font-bold">Fastest Response on WhatsApp</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Delivering hot to: {STORE_CONFIG.address.deliveryRadius}.
            </p>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              Chat on WhatsApp
            </a>
          </div>
        </div>

        {/* Inquiry Form */}
        <div className="lg:col-span-7">
          {submitted ? (
            <div className="p-10 rounded-2xl bg-white border border-[#E6DFD3] text-center">
              <CheckCircle2 className="w-12 h-12 text-[#15803D] mx-auto mb-4" />
              <h2 className="font-display text-2xl font-bold text-[#0F172A] mb-2">
                Thanks for reaching out, {name}!
              </h2>
              <p className="text-sm text-[#52525B] max-w-md mx-auto mb-6">
                We received your inquiry about <strong>{subject}</strong>. For urgent delivery updates, feel free to message us directly on WhatsApp.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setMessage('');
                }}
                className="px-5 py-2.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold cursor-pointer"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="p-7 sm:p-8 rounded-2xl bg-white border border-[#E6DFD3] space-y-5">
              <h2 className="font-display text-2xl font-bold text-[#0F172A]">Send Us a Message</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="cnt-name" className="block text-xs font-semibold text-[#111827] mb-1.5">
                    Your Name *
                  </label>
                  <input
                    id="cnt-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#FBF9F5] border border-[#E6DFD3] text-sm focus:outline-none focus:border-[#0F172A]"
                  />
                </div>
                <div>
                  <label htmlFor="cnt-phone" className="block text-xs font-semibold text-[#111827] mb-1.5">
                    Phone / WhatsApp *
                  </label>
                  <input
                    id="cnt-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0300 1234567"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#FBF9F5] border border-[#E6DFD3] text-sm focus:outline-none focus:border-[#0F172A]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="cnt-subject" className="block text-xs font-semibold text-[#111827] mb-1.5">
                  Topic
                </label>
                <select
                  id="cnt-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FBF9F5] border border-[#E6DFD3] text-sm focus:outline-none focus:border-[#0F172A]"
                >
                  <option>General Inquiry</option>
                  <option>Family / Bulk Catering Order</option>
                  <option>Delivery Zone Question</option>
                  <option>Order Feedback</option>
                </select>
              </div>

              <div>
                <label htmlFor="cnt-msg" className="block text-xs font-semibold text-[#111827] mb-1.5">
                  Message *
                </label>
                <textarea
                  id="cnt-msg"
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us how we can help..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FBF9F5] border border-[#E6DFD3] text-sm focus:outline-none focus:border-[#0F172A] resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#C2271D] hover:bg-[#9F1F17] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Send Message
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
