"use client";

import { useState } from "react";

export default function Home() {
  const menuItems = [
    {
      name: "🥪 Mayo Risol",
      desc: "Crispy risol isi mayo, sayur, dan rempah khas.",
      price: "¥450",
      images: [
        "https://images.unsplash.com/photo-1604908554027-2fbc5b3b9d2b?auto=format&fit=crop&w=700&q=80",
        "https://images.unsplash.com/photo-1625944525903-cf0c3e6a3b6a?auto=format&fit=crop&w=700&q=80"
      ],
      quantity: 5
    },
    {
      name: "🥬 Vegetable Risol",
      desc: "Risol goreng isi sayur segar, saus pedas manis.",
      price: "¥420",
      images: [
        "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=700&q=80",
        "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=700&q=80"
      ],
      quantity: 4
    },
    {
      name: "🍗 Ayam Geprek Bento",
      desc: "Porsi bento ayam geprek dengan nasi dan sambal.",
      price: "¥690",
      images: [
        "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=700&q=80",
        "https://images.unsplash.com/photo-1600891964599-f61ba0e24092?auto=format&fit=crop&w=700&q=80"
      ],
      quantity: 3
    },
  ];
  const [openImage, setOpenImage] = useState(false);
  const [selectedItemIndex, setSelectedItemIndex] = useState(0);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [openCart, setOpenCart] = useState(false);
  const [cart, setCart] = useState<Record<number, number>>({});
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [cartPulse, setCartPulse] = useState(false);
  const [showFlyText, setShowFlyText] = useState(false);
  const [shippingAddress, setShippingAddress] = useState("1-1-1 Matsuyama, Ehime, Japan");
  const [shippingCost, setShippingCost] = useState<number | null>(null);
  const [shippingError, setShippingError] = useState<string>("");
  const [isShippingLoading, setIsShippingLoading] = useState(false);

  const openZoom = (index: number, imageIndex = 0) => {
    setSelectedItemIndex(index);
    setSelectedImageIndex(imageIndex);
    setOpenImage(true);
  };

  const addToCart = (index: number) => {
    const item = menuItems[index];
    const currentQty = cart[index] ?? 0;
    if (currentQty >= item.quantity) {
      window.alert(`Only ${item.quantity} servings of ${item.name} are available.`);
      return;
    }
    setCart((prev) => ({ ...prev, [index]: currentQty + 1 }));
    setShowFlyText(true);
    setCartPulse(true);
    window.setTimeout(() => setShowFlyText(false), 800);
    window.setTimeout(() => setCartPulse(false), 400);
  };

  const increaseQty = (index: number) => {
    const item = menuItems[index];
    setCart((prev) => {
      const currentQty = prev[index] ?? 0;
      if (currentQty >= item.quantity) {
        return prev;
      }
      return { ...prev, [index]: currentQty + 1 };
    });
  };

  const decreaseQty = (index: number) => {
    setCart((prev) => {
      const qty = (prev[index] ?? 0) - 1;
      if (qty <= 0) {
        const copy = { ...prev };
        delete copy[index];
        return copy;
      }
      return { ...prev, [index]: qty };
    });
  };

  const removeFromCart = (index: number) => {
    setCart((prev) => {
      const copy = { ...prev };
      delete copy[index];
      return copy;
    });
  };

  const getCount = () => Object.values(cart).reduce((sum, val) => sum + val, 0);
  const getCartItems = () => Object.entries(cart).map(([idx, qty]) => {
    const item = menuItems[Number(idx)];
    return { index: Number(idx), qty, ...item };
  });

  const productTotal = getCartItems().reduce((sum, item) => {
    const amount = Number(item.price.replace(/[^0-9]/g, ""));
    return sum + amount * item.qty;
  }, 0);

  const getTotal = () => {
    if (shippingCost === null) return productTotal;
    return productTotal + shippingCost;
  };

  const calculateShipping = async () => {
    if (!shippingAddress.trim()) {
      setShippingError("Enter your destination address.");
      return;
    }
    setShippingError("");
    setIsShippingLoading(true);

    const tryGeocode = async (query: string) => {
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=jp&limit=1`;
      const res = await fetch(url, {
        headers: { "User-Agent": "made-by-mood/1.0" },
      });
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) return data[0];
      return null;
    };

    try {
      let dest = await tryGeocode(shippingAddress);
      if (!dest) {
        const normalized = shippingAddress.replace(/〒\s*/g, "").replace(/[Ａ-Ｚａ-ｚ０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 65248));
        dest = await tryGeocode(normalized);
      }
      if (!dest) {
        const postal = shippingAddress.match(/[0-9\-]{3,}/)?.[0] || "550-0027";
        dest = await tryGeocode(`${postal} Osaka, Japan`);
      }
      if (!dest) {
        throw new Error("Could not geocode destination address.");
      }
      const originLat = 33.839;
      const originLon = 132.765;
      const destLat = Number(dest.lat);
      const destLon = Number(dest.lon);
      const rad = (x: number) => (x * Math.PI) / 180;
      const R = 6371;
      const dLat = rad(destLat - originLat);
      const dLon = rad(destLon - originLon);
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(rad(originLat)) * Math.cos(rad(destLat)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const km = R * c;
      if (km < 1) {
        setShippingCost(0);
        setShippingError("Local delivery (<1km): free shipping");
      } else {
        const estimated = Math.round(350 + km * 45);
        setShippingCost(estimated);
        setShippingError("");
      }
    } catch (error) {
      setShippingCost(null);
      setShippingError(error instanceof Error ? error.message : "Shipping API failed.");
    } finally {
      setIsShippingLoading(false);
    }
  };

  const sendWhatsAppOrder = () => {
    const items = getCartItems();
    if (items.length === 0) {
      window.alert("Add items to your cart first.");
      return;
    }
    const lines = [
      "Hi Made By Mood! 🎉",
      "I want to order:",
      ...items.map((item) => `${item.qty} x ${item.name}`),
      `Products total: ¥${productTotal}`,
    ];
    if (shippingCost !== null) {
      lines.push(`Shipping: ¥${shippingCost}`);
    }
    lines.push(`Grand total: ¥${getTotal()}`);
    lines.push("Your pickup/delivery address: " + shippingAddress);
    lines.push("Please confirm availability and delivery time.");

    const text = lines.join("%0A");
    const phone = "+6289678053050";
    window.open(`https://wa.me/${phone.replace(/\D/g, "")}?text=${text}`, "_blank");
  };

  const prevImage = () => {
    const images = menuItems[selectedItemIndex]?.images ?? [];
    if (!images.length) return;
    setSelectedImageIndex((idx) => (idx - 1 + images.length) % images.length);
  };
  const nextImage = () => {
    const images = menuItems[selectedItemIndex]?.images ?? [];
    if (!images.length) return;
    setSelectedImageIndex((idx) => (idx + 1) % images.length);
  };

  const onTouchStart = (e: any) => {
    setTouchStartX(e.touches[0]?.clientX ?? null);
  };

  const onTouchEnd = (e: any) => {
    if (touchStartX === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX;
    const diff = endX - touchStartX;
    if (diff > 40) {
      prevImage();
    } else if (diff < -40) {
      nextImage();
    }
    setTouchStartX(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-100 via-amber-50 to-rose-50 text-slate-900">
      <style>{`@keyframes flyUp { 0% { transform: translateY(0); opacity: 1; } 100% { transform: translateY(-50px); opacity: 0; } } .animate-fly-up { animation: flyUp 0.7s ease-out; }`}</style>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-3 py-6 sm:px-6 lg:px-8">
        <header className="overflow-hidden rounded-3xl bg-linear-to-r from-amber-500 via-emerald-500 to-rose-600 p-5 text-white shadow-2xl sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-100">Made By Mood</p>
              <h1 className="mt-1 text-3xl font-black leading-tight sm:text-5xl">Unlock Happy Food Moments in Japan</h1>
              <p className="mt-3 text-sm text-amber-100 sm:text-base">Flavorful bento combos, warm comfort curries, and mood-lifting sets made daily in Matsuyama.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">Fast delivery</span>
                <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">Daily fresh</span>
                <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">WhatsApp order</span>
              </div>
            </div>
            <button className="rounded-full bg-white px-4 py-2 text-sm font-bold text-orange-600 shadow-lg transition hover:scale-105">Browse Menu</button>
          </div>
        </header>

        <section className="grid gap-4 sm:grid-cols-2">
          <article className="rounded-3xl bg-gradient-to-br from-amber-100 via-orange-200 to-orange-100 p-4 shadow-lg">
            <p className="text-xs font-semibold uppercase tracking-wider text-orange-700">How to order</p>
            <ol className="mt-2 space-y-1 text-sm text-orange-900">
              <li className="font-semibold">1) Choose your craving-packed dish</li>
              <li className="font-semibold">2) Add to cart and set delivery</li>
              <li className="font-semibold">3) Confirm via WhatsApp and enjoy</li>
            </ol>
          </article>
          <article className="rounded-3xl bg-gradient-to-br from-green-100 via-emerald-200 to-emerald-100 p-4 shadow-lg">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Why we taste amazing</p>
            <ul className="mt-2 space-y-1 text-sm text-slate-700">
              <li>• Chef-crafted comfort flavors</li>
              <li>• Premium ingredients, daily prep</li>
              <li>• Real Japanese kitchen freshness</li>
            </ul>
          </article>
        </section>

        <section className="rounded-3xl bg-white p-4 shadow-lg sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Today’s Appetizing Menu</h2>
              <p className="text-xs text-slate-500">Designed to increase appetite, one tasty plate at a time.</p>
            </div>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">Fresh from Matsuyama</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {menuItems.map((item, idx) => (
              <div
                key={item.name}
                className={`rounded-2xl border p-3 text-slate-800 shadow-sm transition duration-300 ${
                  idx === 0 ? "border-emerald-300 bg-emerald-50/70 animate-pulse" : "border-emerald-200 bg-white hover:-translate-y-1"
                }`}>
                  <button type="button" onClick={() => openZoom(idx, 0)} className="h-20 w-full overflow-hidden rounded-xl">
                  <img src={item.images[0]} alt={item.name} className="h-full w-full object-cover transition hover:scale-105" loading="lazy" />
                </button>
                <div className="mt-2 flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold">{item.name}</h3>
                    <p className="text-[11px] text-emerald-700">{item.quantity} servings available</p>
                  </div>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">{item.price}</span>
                </div>
                <p className="mt-1 text-xs text-slate-600">{item.desc}</p>
                <div className="mt-2 flex justify-between items-center">
                  <p className="text-[11px] font-semibold text-emerald-700">Stock: {item.quantity}</p>
                  <button onClick={() => addToCart(idx)} className="rounded-full bg-emerald-500 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-600">Add</button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <footer className="rounded-2xl bg-emerald-600 p-3 text-center text-sm text-white shadow-md sm:p-4">
          <p className="font-medium">Let's make selling food fun across Japan! 🎉 <a href="mailto:hello@made-bymood.jp" className="underline">hello@made-bymood.jp</a></p>
          <p className="mt-1 text-xs text-emerald-100">Responsive for Android + web with minimal cheerful style.</p>
        </footer>
      </div>

      {openImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="relative max-w-3xl rounded-2xl bg-white p-2 shadow-2xl">
            <button className="absolute right-2 top-2 rounded-full bg-slate-800 px-2 py-1 text-xs font-semibold text-white" onClick={() => setOpenImage(false)}>Close</button>
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              <img
                src={menuItems[selectedItemIndex]?.images[selectedImageIndex] ?? menuItems[selectedItemIndex]?.images[0]}
                alt={menuItems[selectedItemIndex]?.name ?? "Menu image"}
                className="h-72 w-full max-w-2xl object-cover sm:h-96"
                onTouchStart={onTouchStart}
                onTouchEnd={onTouchEnd}
                onClick={() => setOpenImage(false)}
              />
            </div>
            <div className="mt-2 flex items-center justify-center gap-2 text-xs text-slate-500">
              <button onClick={prevImage} className="rounded-full bg-emerald-100 px-2 py-0.5">◀</button>
              <span>{selectedImageIndex + 1} / {menuItems[selectedItemIndex]?.images.length ?? 1}</span>
              <button onClick={nextImage} className="rounded-full bg-emerald-100 px-2 py-0.5">▶</button>
            </div>
            <p className="mt-1 text-center text-xs text-slate-500">Swipe left/right to slide smoothly. Tap image to close.</p>
          </div>
        </div>
      )}
      <div className="fixed bottom-5 right-5 z-40 flex items-center flex-col gap-1">
        {showFlyText && <div className="animate-fly-up rounded-full bg-emerald-700 px-2 py-1 text-xs font-semibold text-white shadow-sm">+1</div>}
        <button onClick={() => setOpenCart(true)} className={`flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-xl transition hover:bg-emerald-700 ${cartPulse ? "animate-pulse" : ""}`}>
          <span className="inline-block h-5 w-5 rotate-[-15deg]">🛒</span>
          Cart
          <span className="ml-1 rounded-full bg-white px-2 py-0.5 text-xs font-bold text-emerald-700">{getCount()}</span>
        </button>
      </div>

      {openCart && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3">
          <div className="w-full max-w-md rounded-t-3xl bg-white p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-emerald-600">Your cart</p>
                <h3 className="text-xl font-bold text-slate-900">{getCount()} items</h3>
              </div>
              <button onClick={() => setOpenCart(false)} className="rounded-full bg-slate-200 px-2 py-1 text-xs">Close</button>
            </div>
            {getCartItems().length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">Your cart is empty. Add delicious meals!</p>
            ) : (
              <div className="space-y-3">
                {getCartItems().map((item) => (
                  <div key={item.index} className="rounded-xl border border-slate-200 p-2">
                    <div className="flex gap-2">
                      <img src={item.images[0]} alt={item.name} className="h-14 w-14 rounded-lg object-cover" loading="lazy" />
                      <div className="flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold text-slate-800">{item.name}</p>
                          <button onClick={() => removeFromCart(item.index)} className="text-xs text-rose-500">Remove</button>
                        </div>
                        <p className="text-xs text-slate-500">{item.price}</p>
                        <div className="mt-2 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <button onClick={() => decreaseQty(item.index)} className="rounded-full bg-slate-200 px-2">−</button>
                            <span className="w-6 text-center text-sm font-semibold">{item.qty}</span>
                            <button
                              onClick={() => increaseQty(item.index)}
                              disabled={item.qty >= item.quantity}
                              className={`rounded-full px-2 ${item.qty >= item.quantity ? "bg-slate-100 text-slate-400" : "bg-slate-200 hover:bg-slate-300"}`}>
                              +
                            </button>
                          </div>
                          <span className="text-xs font-semibold text-slate-700">¥{Number(item.price.replace(/[^0-9]/g, "")) * item.qty}</span>
                        </div>
                        {item.qty >= item.quantity && <p className="mt-1 text-[11px] font-semibold text-rose-600">Reached max available stock</p>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Shipping estimate</p>
              <p className="text-[11px] text-slate-600">From: Runa Soreiyu Kuwabara, Matsuyama, Ehime</p>
              <input
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1 text-xs"
                placeholder="Enter destination address"
              />
              <div className="mt-2 flex gap-2">
                <button
                  onClick={calculateShipping}
                  disabled={isShippingLoading}
                  className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-300">
                  {isShippingLoading ? "Checking..." : "Calculate shipping"}
                </button>
                <span className="mt-1 text-xs font-semibold text-emerald-700">{shippingCost !== null ? `¥${shippingCost}` : "No estimate yet"}</span>
              </div>
              {shippingError && <p className="mt-1 text-xs text-rose-600">{shippingError}</p>}
            </div>
            <div className="mt-3 rounded-xl bg-emerald-50 p-2 text-right text-sm font-semibold text-emerald-700">Total (incl. shipping): ¥{getTotal()}</div>
            <div className="mt-2 flex gap-2">
              <button onClick={sendWhatsAppOrder} className="flex-1 rounded-full bg-emerald-600 px-3 py-2 text-sm font-semibold text-white">Order via WhatsApp</button>
              <button onClick={() => setOpenCart(false)} className="flex-1 rounded-full border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700">Close</button>
            </div>
            <p className="mt-2 text-xs text-slate-500">You can also contact us directly on WhatsApp: <a className="font-bold text-emerald-700 underline" href="https://wa.me/6289678053050" target="_blank">+62 896-7805-3050</a>.</p>
          </div>
        </div>
      )}
    </div>
  );
}
