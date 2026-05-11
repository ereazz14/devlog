import { useState, useEffect } from "react";

export default function LogForm({ addLog, updateLog, editingLog, setEditingLog, categories, showToast }) {
  // YENİ: State'leri başlatırken LocalStorage'da taslak var mı diye bakıyoruz
  const [title, setTitle] = useState(() => localStorage.getItem("devlog_draft_title") || "");
  const [category, setCategory] = useState(() => localStorage.getItem("devlog_draft_category") || "");
  const [content, setContent] = useState(() => localStorage.getItem("devlog_draft_content") || "");

  // YENİ: Kullanıcı her harf girdiğinde (editing modunda değilken) taslağı gizlice kaydediyoruz
  useEffect(() => {
    if (!editingLog) {
      localStorage.setItem("devlog_draft_title", title);
      localStorage.setItem("devlog_draft_category", category);
      localStorage.setItem("devlog_draft_content", content);
    }
  }, [title, category, content, editingLog]);

  // Düzenleme moduna geçişte veya çıkışta verileri ayarlama
  useEffect(() => {
    if (editingLog) {
      setTitle(editingLog.title);
      setCategory(editingLog.category);
      setContent(editingLog.content);
    } else {
      // Düzenlemeden çıkılırsa formdaki taslağı geri yükle
      setTitle(localStorage.getItem("devlog_draft_title") || "");
      setCategory(localStorage.getItem("devlog_draft_category") || "");
      setContent(localStorage.getItem("devlog_draft_content") || "");
    }
  }, [editingLog]);

  // YENİ: Form başarıyla gönderildiğinde taslağı temizleyen fonksiyon
  const clearDraft = () => {
    localStorage.removeItem("devlog_draft_title");
    localStorage.removeItem("devlog_draft_category");
    localStorage.removeItem("devlog_draft_content");
    setTitle(""); 
    setCategory(""); 
    setContent("");
  };

  const handleSubmit = (e) => {
    if (e) e.preventDefault();
    if (!title || !category || !content) {
      return showToast("Lütfen tüm alanları eksiksiz doldurun!", "error");
    }

    if (editingLog) {
      updateLog({ ...editingLog, title, category, content });
      setEditingLog(null);
    } else {
      addLog(title, category, content);
      clearDraft(); // Sadece yeni kayıt başarıyla eklenince formu ve taslağı temizle
    }
  };

  const handleKeyDown = (e) => {
    if (e.ctrlKey && e.key === "Enter") handleSubmit();
    if (e.key === "Escape" && editingLog) {
      setEditingLog(null);
    }
  };

  return (
    <form 
      onSubmit={handleSubmit} 
      onKeyDown={handleKeyDown} 
      className="bg-gray-800 p-8 rounded-2xl shadow-2xl mb-12 border border-gray-700 relative z-10"
    >
      <div className="flex justify-between items-center mb-6 border-b-2 border-blue-500/30 pb-2">
        <h2 className="text-2xl font-bold text-gray-100 inline-block">
          {editingLog ? "Günlüğü Düzenle" : "Yeni Günlük Ekle"}
        </h2>
        <span className="text-[10px] text-gray-500 font-mono hidden sm:block">Kısayol: Ctrl + Enter ile kaydet</span>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <input 
          type="text" placeholder="Konu Başlığı"
          className="bg-gray-900 border border-gray-700 p-3 rounded-lg text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition"
          value={title} onChange={(e) => setTitle(e.target.value)}
        />
        <select 
          className="bg-gray-900 border border-gray-700 p-3 rounded-lg text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition"
          value={category} onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">Kategori Seç</option>
          {categories.map((cat, index) => (
            <option key={index} value={cat}>{cat}</option>
          ))}
        </select>
      </div>
      
      <textarea 
        placeholder="Bugün neler öğrendin? (İpucu: Kodları ` işaretleri arasına yaz, etiketleri # ile belirt)"
        className="w-full bg-gray-900 border border-gray-700 p-4 rounded-lg text-gray-100 mb-6 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition h-32"
        value={content} onChange={(e) => setContent(e.target.value)}
      />
      
      <div className="flex gap-3 items-center justify-between">
        <div className="flex gap-3">
          <button type="submit" className="bg-blue-600 text-white px-6 py-2.5 rounded-lg font-semibold hover:bg-blue-500 transition duration-150 active:scale-95 shadow-[0_0_15px_rgba(37,99,235,0.3)]">
            {editingLog ? "Güncelle" : "Ekle"}
          </button>
          {editingLog && (
            <button type="button" onClick={() => {
              setEditingLog(null);
            }} className="bg-gray-700 text-gray-300 px-6 py-2.5 rounded-lg hover:bg-gray-600 transition border border-gray-600">
              İptal (Esc)
            </button>
          )}
        </div>
        
        {/* Taslak durumunu belirten minik ikon */}
        {!editingLog && (title || content) && (
          <span className="text-[10px] text-gray-500 font-medium animate-pulse flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
            Taslak kaydedildi
          </span>
        )}
      </div>
    </form>
  );
}