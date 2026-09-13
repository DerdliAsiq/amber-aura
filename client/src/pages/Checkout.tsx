import { useState } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import { api, formatPrice } from "@/lib/api";
import { useStore } from "@/contexts/StoreContext";

export default function Checkout() {
  const { cart, cartTotal, clearCart, user } = useStore();
  const [form, setForm] = useState({
    email: user?.email ?? "",
    name: user?.name ?? "",
    city: "İstanbul",
    address: "",
    phone: "",
  });
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (cart.length === 0) {
      toast.error("Sepetin boş");
      return;
    }
    if (!form.email || !form.name || form.address.length < 5) {
      toast.error("E-posta, isim ve adres zorunlu");
      return;
    }
    setBusy(true);
    try {
      const res = await api.checkout({
        ...form,
        items: cart.map((l) => ({ productId: l.product.slug || l.product.id, qty: l.qty })),
      });
      clearCart();
      toast.success(`Sipariş alındı: ${res.orderId.slice(0, 8)}`, {
        description: res.mock
          ? "Stripe test anahtarı yok — mock ödeme ile tamamlandı."
          : "Ödeme oluşturuldu, Stripe ile tamamla.",
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Sipariş başarısız");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f0e7] text-[#2b1710]">
      <div className="container" style={{ paddingTop: 40, paddingBottom: 80, maxWidth: 900 }}>
        <p className="section-kicker">ödeme</p>
        <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 44, margin: 0 }}>
          Siparişi <em style={{ color: "#a55222" }}>tamamla.</em>
        </h1>
        <div style={{ display: "grid", gap: 24, marginTop: 32 }}>
          <div style={{ background: "#fdfbf7", padding: 24, border: "1px solid #dfd1c1" }}>
            {cart.length === 0 ? (
              <p>
                Sepetin boş. <Link href="/">Koleksiyona dön</Link>
              </p>
            ) : (
              cart.map((l, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0" }}>
                  <span>
                    {l.product.name} × {l.qty}
                  </span>
                  <strong>{formatPrice(l.product.price * l.qty)}</strong>
                </div>
              ))
            )}
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12, borderTop: "1px solid #dfd1c1", paddingTop: 12 }}>
              <span>Toplam</span>
              <strong>{formatPrice(cartTotal)}</strong>
            </div>
          </div>
          <div style={{ background: "#fdfbf7", padding: 24, border: "1px solid #dfd1c1", display: "grid", gap: 12 }}>
            {(["email", "name", "city", "address", "phone"] as const).map((k) => (
              <input
                key={k}
                placeholder={k}
                value={form[k]}
                onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                style={{ padding: 12, border: "1px solid #dfd1c1", background: "transparent" }}
              />
            ))}
            <button className="primary-button" onClick={submit} disabled={busy}>
              {busy ? "İşleniyor..." : `Öde — ${formatPrice(cartTotal)}`}
            </button>
            <Link href="/">← Mağazaya dön</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
