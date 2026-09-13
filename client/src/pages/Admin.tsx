import { useEffect, useState } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import { api, type ApiOrder, type ApiProduct } from "@/lib/api";
import { useStore } from "@/contexts/StoreContext";

export default function Admin() {
  const { user } = useStore();
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [form, setForm] = useState({
    slug: "",
    name: "",
    collection: "Eau de Parfum",
    price: 1000,
    volume: "50 ml",
    notes: "",
    image: "",
    stock: 10,
  });

  const load = () => {
    api.products().then(setProducts).catch(() => {});
    api.orders().then(setOrders).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  if (!user || user.role !== "ADMIN") {
    return (
      <div className="container" style={{ padding: 60 }}>
        <p>Admin yetkisi gerekli. Önce admin hesabıyla giriş yap.</p>
        <Link href="/">← Mağaza</Link>
      </div>
    );
  }

  const create = async () => {
    try {
      await api.adminCreateProduct({
        slug: form.slug || form.name.toLocaleLowerCase("tr").replace(/\s+/g, "-"),
        name: form.name,
        collection: form.collection,
        priceKurus: Math.round(Number(form.price) * 100),
        volume: form.volume,
        notes: form.notes || "-",
        image: form.image || "https://images.unsplash.com/photo-1547887538-e3a2f32cb1cc?auto=format&fit=crop&w=900&q=85",
        stock: Number(form.stock),
        tone: "#d88424",
        active: true,
      });
      toast.success("Ürün kaydedildi");
      setForm({ slug: "", name: "", collection: "Eau de Parfum", price: 1000, volume: "50 ml", notes: "", image: "", stock: 10 });
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Hata");
    }
  };

  return (
    <div className="container" style={{ paddingTop: 40, paddingBottom: 80 }}>
      <p className="section-kicker">admin</p>
      <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 40, margin: 0 }}>Panel</h1>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginTop: 24 }}>
        <div style={{ background: "#fdfbf7", padding: 20, border: "1px solid #dfd1c1" }}>
          <h3>Yeni ürün</h3>
          <div style={{ display: "grid", gap: 8 }}>
            {(Object.keys(form) as (keyof typeof form)[]).map((k) => (
              <input
                key={k}
                placeholder={k}
                value={String(form[k])}
                onChange={(e) => setForm({ ...form, [k]: k === "price" || k === "stock" ? Number(e.target.value) : e.target.value })}
                style={{ padding: 10, border: "1px solid #dfd1c1" }}
              />
            ))}
            <button className="primary-button" onClick={create}>Kaydet</button>
          </div>
          <h3 style={{ marginTop: 24 }}>Ürünler ({products.length})</h3>
          {products.map((p) => (
            <div key={p.id} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13 }}>
              <span>{p.name} · {p.collection}</span>
              <strong>{p.price} TL · stok {p.stock}</strong>
            </div>
          ))}
        </div>
        <div style={{ background: "#fdfbf7", padding: 20, border: "1px solid #dfd1c1" }}>
          <h3>Siparişler ({orders.length})</h3>
          {orders.map((o) => (
            <div key={o.id} style={{ borderBottom: "1px solid #eee", padding: "10px 0", fontSize: 13 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <strong>{o.id.slice(0, 8)}</strong>
                <span>{o.status} · {Math.round(o.totalKurus / 100)} TL</span>
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                {(["PAID", "SHIPPED", "CANCELLED"] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => api.adminUpdateOrder(o.id, s).then(load).catch((e) => toast.error(String(e)))}
                    style={{ border: "1px solid #b9723d", padding: "4px 8px", fontSize: 11, cursor: "pointer" }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ marginTop: 24 }}><Link href="/">← Mağaza</Link></div>
    </div>
  );
}
