import { useState, useEffect } from "react";
import LogForm from "../Components/LogForm";
import { createNewLog } from "../Interfaces/logModel";

export default function Dashboard() {
  const [logs, setLogs] = useState(() => {
    const savedLogs = localStorage.getItem("devlogs");
    return savedLogs ? JSON.parse(savedLogs) : [];
  });

  const [categories, setCategories] = useState(() => {
    const savedCats = localStorage.getItem("devlog_categories");
    return savedCats ? JSON.parse(savedCats) : ["Frontend", "Backend", "Veritabanı", "Tasarım", "Genel"];
  });
  
  const [editingLog, setEditingLog] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");
  const [newCatName, setNewCatName] = useState("");
  const [showCatManager, setShowCatManager] = useState(false);

  const [toast, setToast] = useState({ visible: false, message: "", type: "" });
  const [confirmDialog, setConfirmDialog] = useState({ visible: false, message: "", onConfirm: null });

  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if (e.key === "Escape") {
        if (confirmDialog.visible) setConfirmDialog({ visible: false, message: "", onConfirm: null });
        if (showCatManager) setShowCatManager(false);
      }
    };
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [confirmDialog.visible, showCatManager]);

  useEffect(() => { localStorage.setItem("devlogs", JSON.stringify(logs)); }, [logs]);
  useEffect(() => { localStorage.setItem("devlog_categories", JSON.stringify(categories)); }, [categories]);

  const showToast = (message, type = "success") => {
    setToast({ visible: true, message, type });
    setTimeout(() => setToast({ visible: false, message: "", type: "" }), 3000);
  };

  const requestConfirm = (message, onConfirmCallback) => {
    setConfirmDialog({ visible: true, message, onConfirm: onConfirmCallback });
  };

  const addLog = (title, category, content) => {
    const newLog = createNewLog(title, category, content);
    // YENİ: Varsayılan olarak isPinned özelliğini false yapıyoruz
    setLogs([{ ...newLog, isPinned: false }, ...logs]);
    showToast("Yeni günlük başarıyla eklendi!", "success");
  };

  const deleteLog = (id) => {
    requestConfirm("Bu günlüğü silmek istediğine emin misin?", () => {
      setLogs(logs.filter((log) => log.id !== id));
      showToast("Günlük silindi.", "success");
    });
  };

  const updateLog = (updatedLog) => {
    setLogs(logs.map((log) => (log.id === updatedLog.id ? updatedLog : log)));
    showToast("Günlük başarıyla güncellendi!", "success");
  };

  // YENİ: Notu Sabitleme / Yıldızlama Mantığı
  const togglePinLog = (id) => {
    setLogs(logs.map(log => {
      if (log.id === id) {
        const newPinnedState = !log.isPinned;
        showToast(newPinnedState ? "Not başa sabitlendi ⭐" : "Sabitleme kaldırıldı", "success");
        return { ...log, isPinned: newPinnedState };
      }
      return log;
    }));
  };

  const handleAddCategory = () => {
    if (!newCatName.trim()) return;
    if (categories.includes(newCatName.trim())) return showToast("Bu kategori zaten mevcut!", "error");
    setCategories([...categories, newCatName.trim()]);
    setNewCatName("");
    showToast("Kategori eklendi.", "success");
  };

  const handleDeleteCategory = (catToDelete) => {
    requestConfirm(`'${catToDelete}' kategorisini silmek istediğine emin misin?`, () => {
      setCategories(categories.filter(c => c !== catToDelete));
      showToast("Kategori silindi.", "success");
    });
  };

  const handleExportData = () => {
    const dataStr = JSON.stringify(logs, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "devlog-backup.json";
    link.click();
    showToast("Yedek indirildi.", "success");
  };

  const handleImportData = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const importedLogs = JSON.parse(e.target.result);
        const existingIds = new Set(logs.map(l => l.id));
        const newLogs = importedLogs.filter(l => !existingIds.has(l.id));
        setLogs([...newLogs, ...logs]);
        showToast(`${newLogs.length} kayıt içe aktarıldı.`, "success");
      } catch (err) { showToast("Hatalı dosya formatı!", "error"); }
    };
    reader.readAsText(file);
    event.target.value = "";
  };

  const handleCopyCode = (codeText) => {
    navigator.clipboard.writeText(codeText.trim());
    showToast("Kod panoya kopyalandı!", "success");
  };

  const calculateReadingTime = (text) => {
    if (!text) return "0 kelime";
    const wordCount = text.trim().split(/\s+/).length;
    const readTime = Math.max(1, Math.ceil(wordCount / 200));
    return `${readTime} dk okuma • ${wordCount} kelime`;
  };

  // YENİ VE KUSURSUZ: Metin Ayrıştırıcı (Multi-line code, Inline Code, Links, Hashtags)
  const renderContentWithCode = (text) => {
    if (!text) return "";
    
    // 1. Önce 3 backtick (```) ile yazılan ÇOK SATIRLI kodları ayırıyoruz ([\s\S]+? boşluklar dahil her şeyi alır)
    const multiLineRegex = /```([\s\S]+?)```/g;
    const multiParts = text.split(multiLineRegex);

    return multiParts.map((mPart, mIdx) => {
      // Çift indeksler normal metin, tek indeksler çok satırlı kod bloğudur
      if (mIdx % 2 === 1) {
        return (
          <div key={`m-${mIdx}`} className="relative group my-4 rounded-xl overflow-hidden border border-slate-700 shadow-lg">
            <div className="bg-slate-800/80 px-4 py-1.5 flex justify-between items-center border-b border-slate-700">
              <span className="text-xs font-mono text-slate-400">code snippet</span>
              <button 
                onClick={() => handleCopyCode(mPart)}
                className="text-xs text-slate-300 bg-slate-700/50 hover:bg-slate-600 px-2 py-1 rounded transition-colors"
              >
                Kopyala
              </button>
            </div>
            <pre className="bg-slate-950 p-4 text-green-400 font-mono text-sm overflow-x-auto whitespace-pre">
              <code>{mPart.trim()}</code>
            </pre>
          </div>
        );
      }

      // 2. Çok satırlı olmayan yerlerde TEK SATIRLI kodları (`) arıyoruz
      const inlineRegex = /`([^`]+)`/g;
      const inlineParts = mPart.split(inlineRegex);

      return inlineParts.map((iPart, iIdx) => {
        if (iIdx % 2 === 1) {
          return (
            <code 
              key={`i-${mIdx}-${iIdx}`} 
              onClick={() => handleCopyCode(iPart)}
              title="Kopyalamak için tıkla"
              className="bg-gray-900 text-green-400 px-1.5 py-0.5 rounded text-sm font-mono border border-gray-700 shadow-inner cursor-pointer hover:bg-gray-800 hover:border-green-500/50 hover:text-green-300 transition-all duration-200"
            >
              {iPart}
            </code>
          );
        }

        // 3. Kod olmayan metinlerde LİNKLERİ (https://) arıyoruz
        const linkRegex = /(https?:\/\/[^\s]+)/g;
        const linkParts = iPart.split(linkRegex);

        return linkParts.map((lPart, lIdx) => {
          if (lIdx % 2 === 1) {
            return (
              <a 
                key={`l-${mIdx}-${iIdx}-${lIdx}`} 
                href={lPart} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-indigo-400 font-medium hover:text-indigo-300 underline underline-offset-2 transition-colors"
              >
                {lPart}
              </a>
            );
          }

          // 4. Son olarak kalan metinlerde HASHTAGLERİ (#) arıyoruz
          const hashtagRegex = /#(\w+)/g;
          const hashtagParts = lPart.split(hashtagRegex);

          return hashtagParts.map((hPart, hIdx) => {
            if (hIdx % 2 === 1) {
              return (
                <span key={`h-${mIdx}-${iIdx}-${lIdx}-${hIdx}`} className="text-cyan-400 font-medium hover:text-cyan-300 cursor-pointer transition-colors">
                  #{hPart}
                </span>
              );
            }
            return <span key={`text-${mIdx}-${iIdx}-${lIdx}-${hIdx}`}>{hPart}</span>;
          });
        });
      });
    });
  };

  const barColors = ["bg-blue-500", "bg-emerald-500", "bg-purple-500", "bg-amber-500", "bg-rose-500"];
  const categoryStats = categories.map(cat => ({
    name: cat,
    count: logs.filter(log => log.category === cat).length,
    percentage: logs.length > 0 ? Math.round((logs.filter(log => log.category === cat).length / logs.length) * 100) : 0
  })).filter(c => c.count > 0).sort((a, b) => b.count - a.count);

  const processedLogs = logs
    .filter((log) => (log.title + log.content).toLowerCase().includes(searchTerm.toLowerCase()) && (filterCategory === "" || log.category === filterCategory))
    .sort((a, b) => {
      // YENİ: Sabitlenen notlar (isPinned) her zaman en üstte yer alır
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      
      // Sabitlik durumları aynıysa normal sıralamaya devam et
      if (sortOrder === "newest") return b.id - a.id;
      if (sortOrder === "oldest") return a.id - b.id;
      if (sortOrder === "a-z") return a.title.localeCompare(b.title);
      return 0;
    });

  return (
    <div className="max-w-5xl mx-auto p-4 py-12 md:py-20 relative">
      
      {toast.visible && (
        <div className={`fixed top-5 right-5 z-50 px-6 py-3 rounded-lg shadow-xl border-l-4 font-medium transition-all duration-300 animate-in slide-in-from-right-8 ${toast.type === "error" ? "bg-gray-800 border-red-500 text-red-100" : "bg-gray-800 border-green-500 text-green-100"}`}>
          {toast.message}
        </div>
      )}

      {confirmDialog.visible && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-gray-800 p-6 rounded-2xl border border-gray-700 shadow-2xl max-w-sm w-full animate-in zoom-in-95">
            <h3 className="text-xl font-bold text-gray-100 mb-2">Emin misin?</h3>
            <p className="text-gray-400 mb-6 text-sm">{confirmDialog.message}</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setConfirmDialog({ visible: false })} className="px-4 py-2 text-gray-300 hover:bg-gray-700 rounded-lg transition">İptal (Esc)</button>
              <button onClick={() => { confirmDialog.onConfirm(); setConfirmDialog({ visible: false }); }} className="bg-red-600/20 text-red-400 px-4 py-2 rounded-lg font-semibold hover:bg-red-600 hover:text-white transition">Evet, Sil</button>
            </div>
          </div>
        </div>
      )}

      <header className="mb-12 text-center relative z-10">
        <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight text-slate-100 mb-4">
          Dev<span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">Log</span>_
        </h1>
        <p className="text-sm font-mono text-gray-400">&lt;Staj Günlüğüm /&gt;</p>
      </header>

      <div className="flex flex-wrap justify-end gap-3 mb-6 relative z-10">
        <input type="file" id="backup-upload" accept=".json" className="hidden" onChange={handleImportData} />
        <button onClick={() => document.getElementById('backup-upload').click()} className="text-xs font-bold text-green-400 bg-gray-900 px-4 py-2 rounded-full border border-gray-800 hover:bg-gray-800 transition">⬇ İçe Aktar</button>
        <button onClick={handleExportData} className="text-xs font-bold text-purple-400 bg-gray-900 px-4 py-2 rounded-full border border-gray-800 hover:bg-gray-800 transition">⬆ Dışa Aktar</button>
        <button onClick={() => setShowCatManager(!showCatManager)} className="text-xs font-bold text-blue-400 bg-gray-900 px-4 py-2 rounded-full border border-gray-800 hover:bg-gray-800 transition">⚙ Kategoriler</button>
      </div>

      {showCatManager && (
        <div className="bg-gray-800/80 backdrop-blur-sm p-6 md:p-8 rounded-[2rem] mb-8 border border-gray-700 shadow-xl animate-in fade-in slide-in-from-top-4 relative z-10">
          <div className="flex gap-3 mb-6">
            <input type="text" placeholder="Yeni kategori..." value={newCatName} onChange={(e) => setNewCatName(e.target.value)} className="flex-1 p-3 rounded-xl bg-gray-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50" />
            <button onClick={handleAddCategory} className="bg-blue-600 text-white px-6 py-3 rounded-xl font-semibold">Ekle</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat, idx) => (
              <div key={idx} className="bg-gray-950 px-4 py-2 rounded-full border border-slate-800 flex items-center gap-3 shadow-sm hover:border-slate-700 transition-colors">
                <span className="text-sm font-medium text-slate-300">{cat}</span>
                <button onClick={() => handleDeleteCategory(cat)} className="text-red-400 hover:text-red-600 font-bold text-xs transition-colors">✕</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {logs.length > 0 && (
        <div className="mb-12 space-y-4 relative z-10">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-900 p-6 rounded-[2rem] border border-slate-800 flex items-center justify-between shadow-md">
              <span className="text-slate-500 font-medium text-sm">Toplam Kayıt</span>
              <span className="text-4xl font-bold text-slate-100">{logs.length}</span>
            </div>
            <div className="bg-gray-900 relative overflow-hidden p-6 rounded-[2rem] border border-slate-800 flex items-center justify-between shadow-md">
              <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 to-cyan-500/5 pointer-events-none"></div>
              <span className="font-medium text-indigo-300 text-sm relative z-10">Kategori</span>
              <span className="text-4xl font-bold text-indigo-100 relative z-10">{categories.length}</span>
            </div>
          </div>
          {categoryStats.length > 0 && (
            <div className="bg-gray-900 p-6 rounded-[2rem] border border-slate-800 shadow-md">
              <div className="h-2.5 w-full flex rounded-full overflow-hidden mb-3">
                {categoryStats.map((stat, idx) => <div key={idx} style={{ width: `${stat.percentage}%` }} className={`${barColors[idx % barColors.length]} hover:opacity-80 transition-opacity`} title={`${stat.name}: %${stat.percentage}`} />)}
              </div>
              <div className="flex flex-wrap gap-3 text-xs font-medium text-gray-400">
                 {categoryStats.map((stat, idx) => (
                   <div key={idx} className="flex items-center gap-1.5">
                     <span className={`w-3 h-3 rounded-full ${barColors[idx % barColors.length]}`}></span>
                     {stat.name} (%{stat.percentage})
                   </div>
                 ))}
              </div>
            </div>
          )}
        </div>
      )}

      <LogForm addLog={addLog} updateLog={updateLog} editingLog={editingLog} setEditingLog={setEditingLog} categories={categories} showToast={showToast} />

      <div className="relative z-10">
        <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
          <h2 className="text-2xl font-bold text-slate-100 tracking-tight">Kayıtların</h2>
          {logs.length > 0 && (
            <div className="flex flex-wrap gap-3 w-full md:w-auto">
              <input type="text" placeholder="Ara..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="flex-1 md:w-48 bg-gray-900 border border-slate-800 p-3 rounded-xl text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition shadow-sm" />
              <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="bg-gray-900 border border-slate-800 p-3 rounded-xl text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition shadow-sm appearance-none">
                <option value="">Tümü</option>
                {categories.map((cat, idx) => <option key={idx} value={cat}>{cat}</option>)}
              </select>
              <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className="bg-gray-900 border border-slate-800 p-3 rounded-xl text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition shadow-sm appearance-none">
                <option value="newest">Yeni</option>
                <option value="oldest">Eski</option>
                <option value="a-z">A-Z</option>
              </select>
            </div>
          )}
        </div>

        {processedLogs.length === 0 ? (
          <div className="text-center p-16 bg-slate-900/50 border-2 border-dashed border-slate-800 rounded-[2rem] flex flex-col items-center gap-4 text-slate-500 shadow-inner">
            <span className="text-6xl opacity-50">💻</span>
            <p className="text-xl font-semibold text-slate-200">Sistemde kayıt bulunamadı.</p>
            <p className="text-sm">İlk log kaydını yukarıdaki terminal formunu kullanarak başlat!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {processedLogs.map((log) => (
              <div 
                key={log.id} 
                className={`bg-gray-900/50 backdrop-blur-sm p-6 sm:p-8 rounded-[2rem] border flex flex-col sm:flex-row justify-between items-start gap-6 transition-all duration-300 group shadow-md animate-in slide-in-from-bottom-2 duration-300 
                  ${log.isPinned ? "border-yellow-500/40 bg-yellow-900/5 shadow-[0_0_15px_rgba(234,179,8,0.05)]" : "border-slate-800 hover:border-slate-700"}`
                }
              >
                <div className="flex-1 w-full min-w-0">
                  <div className="flex flex-wrap items-center gap-3 mb-4">
                    {/* YENİ: Yıldız / Sabitle Butonu */}
                    <button 
                      onClick={() => togglePinLog(log.id)}
                      title={log.isPinned ? "Sabitlemeyi Kaldır" : "Başa Sabitle"}
                      className={`text-lg transition-transform hover:scale-110 active:scale-95 ${log.isPinned ? "text-yellow-400 drop-shadow-[0_0_5px_rgba(234,179,8,0.5)]" : "text-slate-600 hover:text-yellow-400/50"}`}
                    >
                      {log.isPinned ? "★" : "☆"}
                    </button>
                    
                    <span className="text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-3 py-1.5 rounded-lg whitespace-nowrap">{log.category}</span>
                    <span className="text-xs text-slate-500 font-medium font-mono whitespace-nowrap">{log.date}</span>
                    <span className="text-xs text-slate-600 font-medium flex items-center gap-1 whitespace-nowrap">
                      <span>•</span> {calculateReadingTime(log.content)}
                    </span>
                  </div>
                  
                  <h3 className={`text-xl font-bold mb-3 ${log.isPinned ? "text-yellow-50/90" : "text-slate-100"}`}>
                    {log.title}
                  </h3>
                  
                  {/* Güncellenmiş Parser */}
                  <div className="text-slate-400 text-sm leading-relaxed break-words">
                    {renderContentWithCode(log.content)}
                  </div>
                </div>
                
                <div className="flex gap-2 shrink-0 w-full sm:w-auto md:opacity-0 group-hover:opacity-100 transition-opacity pt-4 sm:pt-0 border-t sm:border-0 border-slate-800">
                  <button 
                    onClick={() => setEditingLog(log)} 
                    className="flex-1 sm:flex-none text-center bg-yellow-500/10 text-yellow-400 hover:bg-yellow-500/20 px-5 py-2.5 rounded-xl transition text-sm font-semibold border border-yellow-500/20 group-hover:animate-in zoom-in-50 duration-200"
                  >
                    Düzenle
                  </button>
                  <button 
                    onClick={() => deleteLog(log.id)} 
                    className="flex-1 sm:flex-none text-center bg-red-500/10 text-red-400 hover:bg-red-500/20 px-5 py-2.5 rounded-xl transition text-sm font-semibold border border-red-100/10 group-hover:animate-in zoom-in-50 duration-200"
                  >
                    Sil
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}