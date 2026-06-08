import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Target, Lock, Mail, ArrowRight, ShieldCheck, Settings, Globe, Database, HelpCircle, Check, AlertTriangle, ChevronLeft, ChevronRight, RefreshCw, Eye } from 'lucide-react';
import { supabase, getApiBase, getSimulatedMode, setSimulatedMode } from '../lib/supabase';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Laragon API Config States
  const isLaravel = import.meta.env.VITE_API_SOURCE === 'laravel';
  const [useSimulation, setUseSimulation] = useState(getSimulatedMode());
  const [showConfig, setShowConfig] = useState(false);
  const [apiUrl, setApiUrl] = useState(getApiBase());
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [simStep, setSimStep] = useState(1);
  const [showVisualSim, setShowVisualSim] = useState(true);
  const [testingConnection, setTestingConnection] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<{
    success: boolean;
    message: string;
    details?: string;
  } | null>(null);

  const testApiConnection = async () => {
    setTestingConnection(true);
    setConnectionStatus(null);
    try {
      // Fetch a simple endpoint from Laravel Router
      const cleanUrl = apiUrl.trim().replace(/\/$/, '');
      const response = await fetch(`${cleanUrl}/categories`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' }
      });
      
      if (response.ok || response.status === 401 || response.status === 200) {
        setConnectionStatus({
          success: true,
          message: 'Berhasil Terhubung! ✅',
          details: `Koneksi ke backend Laragon di "${cleanUrl}" berjalan sukses dan mengembalikan kode status HTTP ${response.status}.`
        });
      } else {
        setConnectionStatus({
          success: false,
          message: 'Gagal Menghubungkan (Status Tidak Normal) ⚠️',
          details: `Berhasil tersambung tetapi server mengembalikan status HTTP ${response.status}. Pastikan database MySQL di Laragon sudah dinyalakan & migrasi database telah dijalankan.`
        });
      }
    } catch (err: any) {
      setConnectionStatus({
        success: false,
        message: 'Gagal Terhubung (Connection Refused / Failed to Fetch) ❌',
        details: `Koneksi ditolak pada "${apiUrl}". Hal ini terjadi karena: 1) Server Apache/Nginx Laragon di laptop Anda BELUM DINYALAKAN, 2) Alamat URL yang dimasukkan salah, atau 3) Browser memblokir karena Anda belum mengizinkan "Insecure content" di Setelan Situs Chrome (Site Settings).`
      });
    } finally {
      setTestingConnection(false);
    }
  };

  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) throw signInError;
      
      if (data.session) {
        navigate('/app/dashboard');
      }
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan saat login.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem('simopro_laravel_api_url', apiUrl.trim());
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
    }, 2000);
  };

  const handleToggleSimulation = (simMode: boolean) => {
    setUseSimulation(simMode);
    setSimulatedMode(simMode);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#0f172a] flex items-center justify-center relative overflow-hidden font-sans selection:bg-red-500/30">
      {/* Animated Background Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-red-600/20 blur-[120px] animate-pulse" style={{ animationDuration: '8s' }}></div>
      <div className="absolute bottom-[-10%] right-[-5%] w-[50%] h-[50%] rounded-full bg-orange-600/10 blur-[150px] animate-pulse" style={{ animationDuration: '12s' }}></div>
      <div className="absolute top-[20%] right-[10%] w-[20%] h-[20%] rounded-full bg-blue-600/10 blur-[100px] animate-pulse" style={{ animationDuration: '10s' }}></div>

      <div className="relative w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-12 lg:gap-24 z-10 py-12">
        
        {/* Left Typography / Branding Section */}
        <div className="flex-1 w-full text-center md:text-left pt-6 md:pt-0">
          <Link to="/" className="inline-flex items-center gap-3 mb-8 group">
            <div className="bg-gradient-to-br from-red-500 to-orange-600 p-3 rounded-2xl shadow-lg shadow-red-500/30 transform group-hover:scale-105 transition-all duration-300">
               <Target className="h-8 w-8 text-white" />
            </div>
            <span className="font-display font-bold text-3xl text-white tracking-tight">SIMOPRO</span>
          </Link>
          
          <h1 className="text-5xl md:text-6xl lg:text-7xl font-display font-bold text-white tracking-tight leading-[1.1] mb-6 font-sans">
            Kelola <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-400 to-orange-400">Target</span><br />
            Dengan Mudah.
          </h1>
          
          <p className="text-lg text-slate-400 max-w-xl mx-auto md:mx-0 mb-10 leading-relaxed">
            Sistem Monitoring Program memberikan kendali penuh atas pencapaian indikator dan target RKJM Anda dalam satu sentuhan.
          </p>

          <div className="flex items-center justify-center md:justify-start gap-6 text-sm font-medium text-slate-500 uppercase tracking-widest hidden sm:flex">
             <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <span>Terintegrasi Database {isLaravel ? 'Lokal (Laragon/MySQL)' : 'Supabase'}</span>
             </div>
          </div>
        </div>

        {/* Right Form Section */}
        <div className="w-full max-w-md">
          <div className="bg-white/10 backdrop-blur-xl border border-white/10 p-8 sm:p-10 rounded-[2.5rem] shadow-2xl relative overflow-hidden transform transition-all hover:border-white/20">
            
            {/* Glossy top edge highlight */}
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"></div>

            <div className="mb-8 text-center">
              <h2 className="text-2xl font-bold text-white mb-2">Masuk ke Dasbor</h2>
              <p className="text-slate-400 text-sm">Gunakan kredensial admin Anda.</p>
            </div>

            <form className="space-y-6" onSubmit={handleLogin}>
              {isLaravel && (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider ml-1">Sumber Database</label>
                  <div className="bg-slate-900/60 p-1 rounded-2xl border border-slate-700/50 flex gap-1">
                    <button
                      type="button"
                      onClick={() => handleToggleSimulation(true)}
                      className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold transition-all ${
                        useSimulation
                          ? 'bg-gradient-to-r from-red-600 to-orange-500 text-white shadow-md'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                      }`}
                    >
                      💡 Mode Simulasi
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleSimulation(false)}
                      className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold transition-all ${
                        !useSimulation
                          ? 'bg-gradient-to-r from-red-600 to-orange-500 text-white shadow-md'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                      }`}
                    >
                      🔗 Laragon Nyata
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-400 leading-normal px-1">
                    {useSimulation 
                      ? "⚡ Berjalan offline dengan database simulasi RKJM di browser. Bebas login pakai email & password apa saja!" 
                      : "🔗 Menghubungkan langsung ke server Laragon lokal di laptop Anda. Perlu mematikan proteksi Mixed Content."}
                  </p>

                  {!useSimulation && (
                    <div className="mt-4 p-4 bg-orange-500/10 border border-orange-500/30 rounded-2xl text-xs text-orange-200 leading-relaxed font-sans space-y-3.5 animate-in fade-in slide-in-from-top-2 duration-300">
                      <div className="flex gap-2 items-center font-bold text-orange-400">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>Wajib Diperbaiki (Agar Tidak Loading Terus):</span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        Browser melarang website online berstandar aman (<strong className="text-white">HTTPS</strong>) mengambil data dari Laragon lokal (<strong className="text-white">HTTP</strong>). Ikuti panduan video atau gambar interaktif di bawah:
                      </p>

                      {/* Visual & Video Help Actions */}
                      <div className="grid grid-cols-2 gap-2">
                        <a
                          href="https://www.youtube.com/results?search_query=how+to+allow+insecure+content+chrome"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-center gap-1.5 py-2 px-2.5 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl text-[11px] transition-all text-center shadow-sm"
                        >
                          🎬 Klik Tonton Video
                        </a>
                        <button
                          type="button"
                          onClick={() => setShowVisualSim(!showVisualSim)}
                          className="flex items-center justify-center gap-1.5 py-2 px-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-[11px] border border-slate-700 transition-all text-center"
                        >
                          👁️ {showVisualSim ? 'Sembunyikan Gambar' : 'Tampilkan Gambar'}
                        </button>
                      </div>

                      {/* Video Link Info Banner */}
                      <p className="text-[10px] text-slate-400 leading-normal bg-black/40 p-2 rounded-lg border border-slate-800">
                        🍿 <strong>Tautan Alternatif Video:</strong> Anda juga dapat membuka YouTube lalu cari keyword: <span className="text-orange-400">"how to allow insecure content in chrome"</span> atau menonton panduan video cepat di YouTube dengan <a href="https://www.youtube.com/watch?v=F_fV3m78-M4" target="_blank" rel="noopener noreferrer" className="text-red-400 underline font-bold hover:text-red-300">Link Video ini 🔗</a>.
                      </p>

                      {showVisualSim && (
                        <div className="mt-3 p-3 bg-slate-900 border border-slate-800 rounded-xl space-y-3">
                          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                              Simulasi Browser Chrome (Langkah {simStep}/5)
                            </span>
                            <div className="flex gap-1">
                              <button
                                type="button"
                                disabled={simStep === 1}
                                onClick={() => setSimStep(Math.max(1, simStep - 1))}
                                className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 transition-colors"
                              >
                                <ChevronLeft className="w-3.5 h-3.5 text-white" />
                              </button>
                              <span className="text-[10px] font-bold text-white px-1.5 self-center">
                                {simStep}/5
                              </span>
                              <button
                                type="button"
                                disabled={simStep === 5}
                                onClick={() => setSimStep(Math.min(5, simStep + 1))}
                                className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 transition-colors"
                              >
                                <ChevronRight className="w-3.5 h-3.5 text-white" />
                              </button>
                            </div>
                          </div>

                          {/* Step-by-Step Interactive Details */}
                          {simStep === 1 && (
                            <div className="space-y-2.5">
                              <p className="text-[10.5px] leading-relaxed text-slate-300">
                                <span className="bg-red-500 text-white rounded-full px-1.5 py-0.5 font-bold mr-1 text-[9px]">Langkah 1</span> Klik <strong>ikon gembok 🔒 atau ikon setelan</strong> yang ada tepat di sebelah kiri alamat URL bar web ini.
                              </p>
                              {/* Chrome Bar Mockup */}
                              <div className="bg-slate-950 border border-slate-800 rounded-lg overflow-hidden font-sans text-[10px]">
                                <div className="bg-slate-900 px-2 py-1.5 flex items-center gap-1 border-b border-slate-850">
                                  <div className="flex gap-1 mr-1.5 shrink-0">
                                    <div className="w-2 h-2 rounded-full bg-red-500/80"></div>
                                    <div className="w-2 h-2 rounded-full bg-yellow-500/80"></div>
                                    <div className="w-2 h-2 rounded-full bg-green-500/80"></div>
                                  </div>
                                  <div className="flex-1 bg-slate-950 px-2.5 py-1 rounded-md flex items-center justify-between text-slate-300 border border-slate-800 relative">
                                    <span className="flex items-center gap-1.5 font-mono truncate text-[9.5px]">
                                      <span className="text-emerald-400 bg-red-500/20 px-1 py-0.5 rounded flex items-center justify-center animate-pulse border border-red-500/40">
                                        🔒 KLIK DISINI
                                      </span>
                                      <span>{window.location.hostname || 'ais-dev-...'}</span>
                                    </span>
                                    <RefreshCw className="w-3 h-3 text-slate-500" />
                                    {/* Pulse Indicator */}
                                    <div className="absolute -left-1 -top-1 w-4 h-4 bg-red-500 rounded-full animate-ping opacity-75"></div>
                                  </div>
                                </div>
                                <div className="p-2.5 text-center text-[10px] text-slate-500 italic">
                                  Klik ikon gembok pada browser Anda sesungguhnya sekarang!
                                </div>
                              </div>
                            </div>
                          )}

                          {simStep === 2 && (
                            <div className="space-y-2.5">
                              <p className="text-[10.5px] leading-relaxed text-slate-300">
                                <span className="bg-red-500 text-white rounded-full px-1.5 py-0.5 font-bold mr-1 text-[9px]">Langkah 2</span> Setelah diklik, panel dropdown akan muncul. Pilih menu <strong>Site settings (Setelan situs)</strong> di baris paling bawah.
                              </p>
                              {/* Open Menu Dialog Mockup */}
                              <div className="bg-slate-950 border border-slate-800 rounded-lg overflow-hidden font-sans text-[10px]">
                                <div className="bg-slate-900 p-1.5 border-b border-slate-850 text-[9px] text-slate-400 font-bold px-3">
                                  CONTOH TAMPILAN POPUP BROWSER:
                                </div>
                                <div className="p-2 max-w-[240px] mx-auto bg-slate-900 border border-slate-700 rounded-lg my-3 space-y-1 text-slate-300 shadow-xl">
                                  <div className="p-1.5 hover:bg-slate-850 rounded flex items-center gap-2 text-slate-400">
                                    <span className="text-[10px]">🔒</span>
                                    <span>Connection is secure</span>
                                  </div>
                                  <div className="p-1.5 hover:bg-slate-850 rounded flex items-center gap-2 text-slate-400">
                                    <span className="text-[10px]">🛡️</span>
                                    <span>Tracking Protection</span>
                                  </div>
                                  <div className="p-1.5 bg-red-500/10 border border-red-500/40 rounded flex items-center justify-between text-yellow-300 font-bold animate-pulse">
                                    <span className="flex items-center gap-2">
                                      <Settings className="w-3 h-3 text-yellow-400" />
                                      <span>⚙️ Site settings</span>
                                    </span>
                                    <span className="text-[8px] bg-red-600 text-white px-1 rounded">KLIK INI</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}

                          {simStep === 3 && (
                            <div className="space-y-2.5">
                              <p className="text-[10.5px] leading-relaxed text-slate-300">
                                <span className="bg-red-500 text-white rounded-full px-1.5 py-0.5 font-bold mr-1 text-[9px]">Langkah 3</span> Tab baru <strong>Settings (Setelan Chrome)</strong> otomatis terbuka. Scroll terus ke bawah sampai Anda menemukan baris opsi bernama <strong>Insecure content (Konten tidak aman)</strong>.
                              </p>
                              {/* Chrome Settings Page Mockup */}
                              <div className="bg-slate-950 border border-slate-800 rounded-lg overflow-hidden font-sans text-[10px] text-slate-300">
                                <div className="bg-slate-900 p-2 border-b border-slate-850 font-bold text-[9px] text-slate-400">
                                  💻 CHROME SETTINGS TAB (SETELAN SITUS)
                                </div>
                                <div className="p-3 space-y-2 text-[9px]">
                                  <div className="p-2 border-b border-slate-850/60 flex justify-between items-center text-slate-400">
                                    <span>📍 Location</span>
                                    <span className="bg-slate-800 px-1.5 py-0.5 rounded text-[8px]">Block (default)</span>
                                  </div>
                                  <div className="p-2 border-b border-slate-850/60 flex justify-between items-center text-slate-400">
                                    <span>📷 Camera</span>
                                    <span className="bg-slate-800 px-1.5 py-0.5 rounded text-[8px]">Ask (default)</span>
                                  </div>
                                  <div className="p-2 bg-yellow-500/5 rounded border border-yellow-500/20 flex justify-between items-center text-yellow-200">
                                    <span className="font-bold flex items-center gap-1">📝 Insecure content (Konten tidak aman)</span>
                                    <span className="bg-red-600/20 text-red-300 border border-red-500/30 px-1.5 py-0.5 rounded text-[8.5px] font-bold">Cari menu ini!</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}

                          {simStep === 4 && (
                            <div className="space-y-2.5">
                              <p className="text-[10.5px] leading-relaxed text-slate-300">
                                <span className="bg-red-500 text-white rounded-full px-1.5 py-0.5 font-bold mr-1 text-[9px]">Langkah 4</span> Ubah pilihan di samping kanannya yang semula <strong>Block (default)</strong> menjadi <strong>Allow (Izinkan)</strong>.
                              </p>
                              {/* Allow Change Dropdown Select Mockup */}
                              <div className="bg-slate-950 border border-slate-800 rounded-lg overflow-hidden font-sans text-[10px] text-slate-300">
                                <div className="bg-slate-900 p-2 border-b border-slate-850 font-bold text-[9px] text-slate-400">
                                  PILIH OPSI BERIKUT:
                                </div>
                                <div className="p-3">
                                  <div className="p-2 bg-emerald-500/10 border border-emerald-500/30 rounded-lg flex items-center justify-between text-emerald-300 font-bold">
                                    <span>📝 Insecure content</span>
                                    <div className="bg-emerald-600 hover:bg-emerald-500 px-2 py-1 rounded text-[9px] text-white flex items-center gap-1 shadow-sm font-sans animate-bounce">
                                      <span>Allow (Izinkan)</span>
                                      <span>✅</span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}

                          {simStep === 5 && (
                            <div className="space-y-2.5">
                              <p className="text-[10.5px] leading-relaxed text-slate-300">
                                <span className="bg-red-500 text-white rounded-full px-1.5 py-0.5 font-bold mr-1 text-[9px]">Langkah 5</span> Sekarang kembali ke halaman tab login web ini, lalu klik tombol **Refresh/Reload 🔄** pada browser Anda.
                              </p>
                              {/* Refresh Mockup */}
                              <div className="bg-slate-950 border border-slate-800 rounded-lg overflow-hidden font-sans text-[10px] text-slate-300">
                                <div className="p-4 bg-slate-900 flex flex-col items-center justify-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => window.location.reload()}
                                    className="p-3 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-500 hover:to-orange-400 text-white rounded-full font-bold shadow-md shadow-red-500/20 flex gap-2 items-center text-xs transition-all tracking-wide scale-105 duration-200 cursor-pointer"
                                  >
                                    <RefreshCw className="w-4 h-4 animate-spin-slow" />
                                    <span>Muat Ulang Halaman Login Sekarang</span>
                                  </button>
                                  <p className="text-[9.5px] text-slate-400 mt-1">
                                    Atau Anda bisa menekan tombol <strong>F5</strong> di keyboard Anda.
                                  </p>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Navigation Buttons Row */}
                          <div className="flex justify-between items-center pt-2 mt-2 border-t border-slate-800">
                            {simStep < 5 ? (
                              <button
                                type="button"
                                onClick={() => setSimStep(simStep + 1)}
                                className="w-full py-1.5 px-3 bg-orange-600 hover:bg-orange-500 text-white font-bold rounded-lg text-center text-[10.5px] transition-colors"
                              >
                                Langkah Selanjutnya &rarr;
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setSimStep(1)}
                                className="w-full py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-lg text-center text-[10.5px] transition-colors"
                              >
                                Balik ke Langkah awal &larr;
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Manual text guide bullet fallback */}
                      <div className="space-y-2 text-[11px] bg-slate-950/60 p-3 rounded-xl border border-slate-800 text-slate-300">
                        <div className="flex gap-1.5 items-start">
                          <span className="font-bold text-white bg-slate-800 w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 text-[10px]">1</span>
                          <span>
                            Di sudut kiri atas Google Chrome Anda (tepat di samping alamat URL web ini), klik tombol <strong>Ikon Gembok 🔒 atau Panel Setelan Situs ⚙️</strong>.
                          </span>
                        </div>
                        <div className="flex gap-1.5 items-start">
                          <span className="font-bold text-white bg-slate-800 w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 text-[10px]">2</span>
                          <span>
                            Pilih menu bernama <strong>Site settings (Setelan situs)</strong>. Anda akan diarahkan ke tab setelan Google Chrome baru.
                          </span>
                        </div>
                        <div className="flex gap-1.5 items-start">
                          <span className="font-bold text-white bg-slate-800 w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 text-[10px]">3</span>
                          <span>
                            Scroll layar ke bawah sampai menemukan opsi <strong>Insecure content (Konten tidak aman)</strong>.
                          </span>
                        </div>
                        <div className="flex gap-1.5 items-start">
                          <span className="font-bold text-white bg-slate-800 w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 text-[10px]">4</span>
                          <span>
                            Ubah statusnya yang semula <strong>Block (Default)</strong> menjadi <strong>Allow (Izinkan)</strong>.
                          </span>
                        </div>
                        <div className="flex gap-1.5 items-start">
                          <span className="font-bold text-white bg-slate-800 w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 text-[10px]">5</span>
                          <span>
                            Kembali ke halaman tab Login ini, lalu tekan tombol <strong>Refresh / Reload 🔄</strong> pada browser Anda. Coba login ulang!
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {error && (
                <div className="bg-red-500/10 border border-red-500/50 p-4 rounded-xl flex items-start gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
                  <div className="text-sm text-red-200 leading-relaxed font-medium">{error}</div>
                </div>
              )}
              
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 ml-1">Email / Pengguna</label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-red-400 transition-colors">
                      <Mail className="h-5 w-5" />
                    </div>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="block w-full bg-slate-900/50 border border-slate-700 rounded-2xl text-white focus:ring-2 focus:ring-red-500/50 focus:border-red-500 sm:text-sm py-3.5 pl-12 pr-4 outline-none transition-all placeholder:text-slate-600"
                      placeholder="admin@example.com"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2 ml-1">
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Kata Sandi</label>
                  </div>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-red-400 transition-colors">
                      <Lock className="h-5 w-5" />
                    </div>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="block w-full bg-slate-900/50 border border-slate-700 rounded-2xl text-white focus:ring-2 focus:ring-red-500/50 focus:border-red-500 sm:text-sm py-3.5 pl-12 pr-4 outline-none transition-all placeholder:text-slate-600"
                      placeholder="••••••••"
                    />
                  </div>
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 py-4 px-4 rounded-2xl shadow-lg shadow-red-500/25 text-sm font-bold text-white bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-500 hover:to-orange-400 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-red-500 disabled:opacity-70 disabled:cursor-not-allowed transition-all transform hover:-translate-y-0.5 active:translate-y-0"
                >
                  {loading ? (
                    <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  ) : (
                    <>
                      Masuk Sekarang
                      <ArrowRight className="w-5 h-5" />
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Laravel Laragon Configuration Segment */}
            {isLaravel && (
              <div className="mt-6 pt-6 border-t border-slate-700/50">
                <button
                  type="button"
                  onClick={() => setShowConfig(!showConfig)}
                  className="w-full flex items-center justify-between text-xs font-semibold text-slate-300 hover:text-white transition-colors py-2 px-3 bg-white/5 rounded-xl border border-white/5 hover:border-white/10"
                >
                  <span className="flex items-center gap-2">
                    <Settings className="w-4 h-4 text-orange-400" />
                    ⚙️ Konfigurasi Server Laragon Lokal
                  </span>
                  <span className="text-[10px] text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
                    {showConfig ? 'Sembunyikan' : 'Buka Panel'}
                  </span>
                </button>

                {showConfig && (
                  <div className="mt-4 p-4 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-300 space-y-4 animate-in fade-in slide-in-from-top-4 duration-200">
                    <form onSubmit={handleSaveConfig} className="space-y-3">
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">
                          URL API Laragon / Laravel Anda
                        </label>
                        <input
                          type="text"
                          value={apiUrl}
                          onChange={(e) => setApiUrl(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg text-xs py-2 px-3 text-white focus:ring-1 focus:ring-orange-500 outline-none font-mono"
                          placeholder="http://localhost/simopro-backend/public/api"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 text-xs bg-orange-600 hover:bg-orange-500 font-bold text-white rounded-lg transition-colors shadow"
                        >
                          {saveSuccess ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-300 animate-bounce" />
                              Tersimpan!
                            </>
                          ) : (
                            <>
                              <Database className="w-3.5 h-3.5" />
                              Simpan URL
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={testApiConnection}
                          disabled={testingConnection}
                          className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-lg border border-slate-700 transition-colors disabled:opacity-50"
                        >
                          {testingConnection ? (
                            <>
                              <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                              </svg>
                              Menghubungkan...
                            </>
                          ) : (
                            <>
                              ⚡ Test Koneksi
                            </>
                          )}
                        </button>
                      </div>
                    </form>

                    {connectionStatus && (
                      <div className={`p-3.5 rounded-lg text-xs leading-relaxed animate-in fade-in slide-in-from-top-2 duration-300 ${
                        connectionStatus.success 
                          ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300' 
                          : 'bg-red-500/10 border border-red-500/30 text-red-300'
                      }`}>
                        <div className="font-bold flex items-center gap-1.5 mb-1 text-[11px]">
                          {connectionStatus.success ? '🟢' : '🔴'} {connectionStatus.message}
                        </div>
                        <p className="text-[10px] text-slate-300 whitespace-pre-line leading-normal">
                          {connectionStatus.details}
                        </p>
                      </div>
                    )}

                    <div className="bg-amber-500/10 border border-amber-500/30 p-3 rounded-lg text-[11px] leading-relaxed text-amber-200">
                      <div className="flex gap-1.5 items-center font-bold mb-1">
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>Kenapa "Failed to Fetch" Terjadi?</span>
                      </div>
                      <p>
                        Anda memuat preview front-end ini lewat website online berstandar aman (<strong>HTTPS</strong>). Browser Anda memblokir request langsung ke server lokal (<strong>HTTP</strong>) milik Laragon demi alasan keamanan (<em>Mixed Content</em>).
                      </p>
                    </div>

                    <div className="space-y-2 text-[11px] border-t border-slate-850 pt-3">
                      <span className="font-bold text-slate-200 block text-[10px] uppercase">
                        3 Solusi Akurat Cara Perbaikannya:
                      </span>
                      <ol className="list-decimal list-inside space-y-2 pl-1 text-slate-400">
                        <li>
                          <strong className="text-white">Jadikan Front-end Lokal (Direkomendasikan)</strong>
                          <p className="ml-4 mt-0.5 text-slate-400">
                            Unduh seluruh folder app ini sebagai ZIP (dari menu setelan/export AI Studio), buka terminal di folder tersebut, lalu jalankan:
                            <code className="block bg-slate-900 px-2 py-1 rounded text-[10px] font-mono text-orange-300 mt-1">
                              npm install && npm run dev
                            </code>
                            Lalu buka alamat front-end lokal Anda (e.g. <span className="text-white">http://localhost:3000</span>). Di sana, koneksi ke Laragon akan berjalan 100% mulus tanpa hambatan CORS/keamanan.
                          </p>
                        </li>
                        <li>
                          <strong className="text-white">Izinkan "Insecure Content" di Google Chrome</strong>
                          <p className="ml-4 mt-0.5 text-slate-400">
                            Jika ingin tetap mengetes langsung di web preview AI Studio ini:
                            <span className="block mt-1 pl-1 border-l-2 border-slate-700">
                              1. Klik ikon <strong>gembok / opsi situs</strong> di paling kiri bar alamat Google Chrome Anda.<br />
                              2. Klik <strong>Site settings (Setelan situs)</strong>.<br />
                              3. Cari menu <strong>Insecure content (Konten tidak aman)</strong>.<br />
                              4. Ubah nilainya menjadi <strong>Allow (Izinkan)</strong>, lalu kembali ke halaman ini dan muat ulang (Reload Page).
                            </span>
                          </p>
                        </li>
                        <li>
                          <strong className="text-white">Sesuaikan URL Laragon Folder di Laragon</strong>
                          <p className="ml-4 mt-0.5 text-slate-400">
                            Jika nama folder laravel Anda di <code>laragon/www/</code> adalah <code>simopro</code>, sesuaikan kolom di atas ke:
                            <code className="block bg-slate-900 px-2 py-0.5 rounded text-[10px] font-mono text-orange-300 mt-1">
                              http://localhost/simopro/public/api
                            </code>
                            Atau jika memakai port virtual 8000:
                            <code className="block bg-slate-900 px-2 py-0.5 rounded text-[10px] font-mono text-orange-300 mt-0.5">
                              http://127.0.0.1:8000/api
                            </code>
                          </p>
                        </li>
                      </ol>
                    </div>
                  </div>
                )}
              </div>
            )}

            {!isLaravel && (
              <div className="mt-8 pt-6 border-t border-slate-700/50">
                <div className="text-[11px] text-slate-400/80 text-center leading-relaxed font-medium">
                  <p>Jika Anda belum memiliki pengguna Supabase, buat melalui Dashboard Supabase Anda. Pengguna pertama otomatis menjadi Admin.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
