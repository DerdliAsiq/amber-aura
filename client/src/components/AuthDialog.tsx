import { useState } from "react";
import { toast } from "sonner";
import { useStore } from "@/contexts/StoreContext";

export default function AuthDialog({ onClose }: { onClose: () => void }) {
  const { login, register } = useStore();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");

  const submit = async () => {
    try {
      if (mode === "login") await login(email, password);
      else await register(email, password, name);
      toast.success("Hoş geldin");
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Hata");
    }
  };

  return (
    <div className="cart-overlay" onClick={onClose}>
      <aside
        className="cart-drawer"
        onClick={(e) => e.stopPropagation()}
        style={{ width: "min(400px, 100%)" }}
      >
        <p className="section-kicker">{mode === "login" ? "giriş" : "kayıt"}</p>
        <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 30, margin: "0 0 20px" }}>
          {mode === "login" ? "Tekrar hoş geldin." : "Aramıza katıl."}
        </h2>
        <div style={{ display: "grid", gap: 10 }}>
          {mode === "register" && (
            <input placeholder="İsim" value={name} onChange={(e) => setName(e.target.value)} style={{ padding: 12, border: "1px solid #dfd1c1" }} />
          )}
          <input placeholder="E-posta" value={email} onChange={(e) => setEmail(e.target.value)} style={{ padding: 12, border: "1px solid #dfd1c1" }} />
          <input placeholder="Şifre" type="password" value={password} onChange={(e) => setPassword(e.target.value)} style={{ padding: 12, border: "1px solid #dfd1c1" }} />
          <button className="primary-button" onClick={submit}>
            {mode === "login" ? "Giriş yap" : "Kayıt ol"}
          </button>
          <button className="text-button" onClick={() => setMode(mode === "login" ? "register" : "login")}>
            {mode === "login" ? "Hesabın yok mu? Kayıt ol" : "Hesabın var mı? Giriş yap"}
          </button>
        </div>
      </aside>
    </div>
  );
}
