import { useMemo, useState } from "react";
import type { CSSProperties } from "react";
import {
  ArrowRight,
  Heart,
  Menu,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  User,
  X,
} from "lucide-react";
import { Toaster, toast } from "sonner";
import { Link, Route, Switch, useLocation } from "wouter";
import { StoreProvider, useStore } from "@/contexts/StoreContext";
import type { ApiProduct } from "@/lib/api";
import { formatPrice } from "@/lib/api";
import AuthDialog from "@/components/AuthDialog";
import Checkout from "@/pages/Checkout";
import Admin from "@/pages/Admin";

const categories = ["Tümü", "Extrait", "Eau de Parfum", "Eau de Toilette", "Eau Fraîche"];

function Storefront() {
  const { products, cart, addToCart: storeAdd, removeFromCart, cartTotal, user, logout } = useStore();
  const [, navigate] = useLocation();
  const [activeCategory, setActiveCategory] = useState("Tümü");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("tr");
    return products.filter((p) => {
      const okCat = activeCategory === "Tümü" || p.collection.includes(activeCategory);
      const okQ = !q || (p.name + p.notes + p.collection).toLocaleLowerCase("tr").includes(q);
      return okCat && okQ;
    });
  }, [products, activeCategory, query]);

  const addToCart = (product: ApiProduct) => {
    storeAdd(product);
    toast.success(`${product.name} çantana eklendi`, {
      description: "Seçimin senin için ayrıldı.",
    });
  };

  const toggleFavorite = (id: string) => {
    setFavorites((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  };

  const scrollToCollection = () => {
    document.getElementById("collection")?.scrollIntoView({ behavior: "smooth" });
  };

  const cartCount = cart.reduce((t, l) => t + l.qty, 0);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#f6f0e7] text-[#2b1710]">
      <div className="grain" aria-hidden="true" />
      <div className="announcement">
        <span>Yeni sezon notaları keşfet</span>
        <span className="announcement-dot" />
        <span>1500 TL üzeri ücretsiz kargo</span>
        <ArrowRight size={13} />
      </div>

      <header className="site-header">
        <div className="container header-inner">
          <button className="mobile-menu-button" onClick={() => setMobileMenu((value) => !value)} aria-label="Menüyü aç">
            <Menu size={20} />
          </button>
          <a className="brand" href="#top" aria-label="Amber Aura ana sayfa">
            <span className="brand-mark"><span /></span>
            <span className="brand-wordmark">amber aura</span>
          </a>
          <nav className={`main-nav ${mobileMenu ? "is-open" : ""}`}>
            <a href="#collection" onClick={() => setMobileMenu(false)}>Koleksiyon</a>
            <a href="#story" onClick={() => setMobileMenu(false)}>Hikâyemiz</a>
            <a href="#ritual" onClick={() => setMobileMenu(false)}>Koku ritüeli</a>
            {user?.role === "ADMIN" && <Link href="/admin" onClick={() => setMobileMenu(false)}>Admin</Link>}
          </nav>
          <div className="header-actions">
            <button className="icon-button" onClick={() => setSearchOpen((value) => !value)} aria-label="Ara">
              <Search size={19} strokeWidth={1.7} />
            </button>
            <button
              className="icon-button"
              onClick={() => (user ? logout() : setAuthOpen(true))}
              aria-label={user ? "Çıkış" : "Giriş"}
              title={user ? user.email : "Giriş / Kayıt"}
            >
              <User size={19} strokeWidth={1.7} />
            </button>
            <button className="icon-button bag-button" onClick={() => setCartOpen(true)} aria-label="Çantayı aç">
              <ShoppingBag size={19} strokeWidth={1.7} />
              {cartCount > 0 && <span className="bag-count">{cartCount}</span>}
            </button>
          </div>
        </div>
        {searchOpen && (
          <div className="search-bar-wrap">
            <div className="container search-bar">
              <Search size={18} />
              <input autoFocus placeholder="Bir nota, koleksiyon veya parfüm ara..." value={query} onChange={(e) => setQuery(e.target.value)} />
              <button onClick={() => { setSearchOpen(false); setQuery(""); }} aria-label="Aramayı kapat"><X size={18} /></button>
            </div>
          </div>
        )}
      </header>

      <main id="top">
        <section className="hero-section">
          <div className="container hero-grid">
            <div className="hero-copy">
              <p className="eyebrow"><Sparkles size={14} /> Kişisel bir imza gibi</p>
              <h1>Teninde kalan,<br /><em>hafızanda yaşayan.</em></h1>
              <p className="hero-description">
                Amber Aura, günün her anına eşlik eden sofistike kokuları; sıcak reçineler, ışıldayan narenciyeler ve zamansız dokularla yeniden yorumlar.
              </p>
              <div className="hero-ctas">
                <button className="primary-button" onClick={scrollToCollection}>Koleksiyonu keşfet <ArrowRight size={17} /></button>
                <button className="text-button" onClick={() => toast("Koku ritüeli yakında", { description: "Sana uygun notaları birlikte keşfedeceğiz." })}>Koku ritüelini başlat <span>↗</span></button>
              </div>
              <div className="hero-proof">
                <div className="avatar-stack" aria-hidden="true"><span>R</span><span>M</span><span>A</span></div>
                <div><div className="stars"><Star size={12} fill="currentColor" /><Star size={12} fill="currentColor" /><Star size={12} fill="currentColor" /><Star size={12} fill="currentColor" /><Star size={12} fill="currentColor" /></div><p>4.9 / 5 <span>·</span> 2.400+ koku sever</p></div>
              </div>
            </div>
            <div className="hero-art" aria-label="Amber Aura parfüm şişesi görseli">
              <div className="art-shadow" />
              <div className="art-orbit orbit-one" />
              <div className="art-orbit orbit-two" />
              <div className="floating-note note-top">TOP NOTE <strong>Saffron</strong></div>
              <div className="floating-note note-bottom">BASE NOTE <strong>Amber</strong></div>
              <div className="hero-bottle">
                <div className="bottle-cap" />
                <div className="bottle-neck" />
                <div className="bottle-body"><span className="bottle-label">AMBER<br /><small>AURA</small></span><i /></div>
              </div>
              <div className="pyramid-glow" />
              <div className="hero-art-caption"><span>01 / 04</span><span>THE AMBER EDIT</span></div>
            </div>
          </div>
          <div className="hero-marquee"><span>EXTRAIT</span><span>EAU DE PARFUM</span><span>EAU DE TOILETTE</span><span>EAU FRAÎCHE</span></div>
        </section>

        <section className="intro-section" id="story">
          <div className="container intro-grid">
            <p className="section-kicker">01 — yaklaşımımız</p>
            <div><h2>İyi bir koku, <em>görünmez</em> bir mücevherdir.</h2><p className="intro-text">Bir anı çağırır, bir ruh halini dönüştürür, seni senden önce anlatır. Amber Aura’da her şişe; rafine ham maddelerin, yavaş olgunlaşmanın ve iyi tasarımın buluştuğu küçük bir ritüeldir.</p><a className="underlined-link" href="#ritual">Atölyemizi tanı <ArrowRight size={15} /></a></div>
          </div>
        </section>

        <section className="collection-section" id="collection">
          <div className="container">
            <div className="section-heading"><div><p className="section-kicker">02 — seçkimiz</p><h2>Bir sonraki <em>imzanı</em> bul.</h2></div><span className="slider-link">{filteredProducts.length} ürün</span></div>
            <div className="category-row">{categories.map((category) => <button key={category} onClick={() => setActiveCategory(category)} className={activeCategory === category ? "active" : ""}>{category}</button>)}</div>
            <div className="product-grid">
              {filteredProducts.map((product) => <article className="product-card" key={product.id}>
                  <div className="product-image" style={{ "--tone": product.tone } as CSSProperties}>
                  {product.badge && <span className="product-badge">{product.badge}</span>}
                  <button className={`favorite-button ${favorites.includes(product.id) ? "liked" : ""}`} onClick={() => toggleFavorite(product.id)} aria-label={`${product.name} favorilere ekle`}><Heart size={17} fill={favorites.includes(product.id) ? "currentColor" : "none"} /></button>
                  <img src={product.image} alt={`${product.name} parfüm`} />
                  <button className="quick-add" onClick={() => addToCart(product)}>Çantaya ekle <Plus size={14} /></button>
                </div>
                <div className="product-info"><div><p className="product-collection">{product.collection}</p><h3>{product.name}</h3></div><strong>{formatPrice(product.price)}</strong></div>
                <p className="product-notes">{product.notes} <span>·</span> {product.volume}</p>
              </article>)}
            </div>
          </div>
        </section>

        <section className="pyramid-section" id="ritual">
          <div className="container pyramid-grid">
            <div className="pyramid-copy"><p className="section-kicker">03 — koku piramidi</p><h2>Kokunun <em>katmanlarını</em> hisset.</h2><p>Bir parfüm, ilk karşılaşmadan teninde bıraktığı son fısıltıya kadar değişir. Koku piramidini keşfet; sana en yakın katmanı bul.</p><button className="outline-button" onClick={() => toast("Koku eşleştirici yakında", { description: "Notalarını seç, sana en yakın Amber Aura'yı bul." })}>Kendi kokunu keşfet <ArrowRight size={16} /></button></div>
            <div className="pyramid-visual">
              <div className="pyramid-level level-1"><span>Üst nota</span><b>İlk izlenim</b><small>0 — 15 dk</small></div>
              <div className="pyramid-level level-2"><span>Kalp nota</span><b>Karakter</b><small>2 — 4 saat</small></div>
              <div className="pyramid-level level-3"><span>Dip nota</span><b>İmza</b><small>Gün boyu</small></div>
            </div>
          </div>
        </section>

        <section className="quote-section">
          <div className="container quote-inner"><span className="quote-mark">“</span><blockquote>Parfüm, kendine anlattığın hikâyenin<br /><em>görünür olmayan cümlesidir.</em></blockquote><p>— Amber Aura manifesto</p></div>
        </section>

        <section className="newsletter-section">
          <div className="container newsletter-inner"><div><p className="section-kicker">04 — içeriden</p><h2>Güzel şeyler<br /><em>yakında kokar.</em></h2></div><div className="newsletter-form"><p>Yeni koleksiyonlar, atölye notları ve sana özel küçük keşifler.</p><div className="input-row"><input placeholder="E-posta adresin" type="email" /><button onClick={() => toast.success("Aramıza hoş geldin", { description: "İlk keşif notlarını çok yakında paylaşacağız." })}>Katıl <ArrowRight size={16} /></button></div><small>Spam yok. Sadece iyi kokular ve güzel hikâyeler.</small></div></div>
        </section>
      </main>

      <footer className="site-footer"><div className="container footer-top"><div><a className="brand footer-brand" href="#top"><span className="brand-mark"><span /></span><span className="brand-wordmark">amber aura</span></a><p>Kokunun daha yavaş, daha güzel<br />bir yerden geldiği.</p></div><div className="footer-links"><div><b>Keşfet</b><a href="#collection">Koleksiyon</a><a href="#story">Hikâyemiz</a><a href="#ritual">Koku piramidi</a></div><div><b>Hesap</b><Link href="/checkout">Ödeme</Link>{user?.role === "ADMIN" ? <Link href="/admin">Admin</Link> : <button className="text-button" onClick={() => setAuthOpen(true)}>Giriş</button>}</div><div><b>Sosyal</b><a href="#top">Instagram ↗</a><a href="#top">Pinterest ↗</a><a href="#top">TikTok ↗</a></div></div></div><div className="container footer-bottom"><span>© 2024 Amber Aura Atelier</span><span>İstanbul · Türkiye</span><span>Gizlilik · Koşullar</span></div></footer>

      {cartOpen && <div className="cart-overlay" onClick={() => setCartOpen(false)}><aside className="cart-drawer" onClick={(event) => event.stopPropagation()}><div className="cart-head"><div><p className="section-kicker">alışveriş çantası</p><h2>Seçimlerin <em>hazır.</em></h2></div><button className="close-button" onClick={() => setCartOpen(false)}><X size={19} /></button></div>{cart.length === 0 ? <div className="empty-cart"><ShoppingBag size={30} strokeWidth={1.2} /><p>Çantanda henüz bir şey yok.</p><button className="text-button" onClick={() => { setCartOpen(false); scrollToCollection(); }}>Koleksiyona dön <ArrowRight size={15} /></button></div> : <><div className="cart-items">{cart.map((line, index) => <div className="cart-item" key={`${line.product.id}-${index}`}><img src={line.product.image} alt="" /><div><p>{line.product.collection}</p><h3>{line.product.name} × {line.qty}</h3><span>{formatPrice(line.product.price * line.qty)}</span></div><button onClick={() => removeFromCart(index)} aria-label="Ürünü çıkar"><X size={15} /></button></div>)}</div><div className="cart-summary"><div><span>Ara toplam</span><strong>{formatPrice(cartTotal)}</strong></div><button className="primary-button" onClick={() => { setCartOpen(false); navigate("/checkout"); }}>Ödemeye geç <ArrowRight size={16} /></button></div></>}</aside></div>}
      {authOpen && <AuthDialog onClose={() => setAuthOpen(false)} />}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Toaster richColors position="top-center" />
      <Switch>
        <Route path="/checkout" component={Checkout} />
        <Route path="/admin" component={Admin} />
        <Route component={Storefront} />
      </Switch>
    </StoreProvider>
  );
}
