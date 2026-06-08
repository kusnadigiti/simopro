import { Link } from 'react-router-dom';
import { Target, Activity, BarChart as BarChartIcon, ArrowRight, ShieldCheck, Zap, Sparkles } from 'lucide-react';
import { useState, useEffect } from 'react';
import { supabase, checkSupabaseConfig } from '../lib/supabase';
import { PieChart as RechartsPieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from 'recharts';

export default function LandingPage() {
  const [stats, setStats] = useState({ 
    programs: 0, 
    metrics: 0, 
    progress: 0, 
    loaded: false,
    statusCounts: { completed: 0, onTrack: 0, atRisk: 0 },
    barData: [] as { name: string, progress: number }[],
    error: null as string | null
  });

  useEffect(() => {
    let targetsSubscription: any = null;

    const fetchStats = async () => {
      if (!checkSupabaseConfig()) {
        setStats(prev => ({ ...prev, loaded: true }));
        return;
      }
      try {
        const { data: targets, error } = await supabase.from('targets').select(`
          *,
          programs ( id, kegiatan, program, komponen )
        `);
        
        if (error) {
          console.error("Error fetching stats:", error);
          setStats(prev => ({ ...prev, loaded: true, error: error.message }));
          return;
        }
        
        if (!targets) {
          setStats(prev => ({ ...prev, loaded: true }));
          return;
        }
        
        const programSet = new Set();
        let totalProgressPercent = 0;
        let statusCounts = { completed: 0, onTrack: 0, atRisk: 0 };
        const barData: { name: string, progress: number, metric: string }[] = [];
        
        targets.forEach((t: any) => {
          if(t.program_id) programSet.add(t.program_id);
          const percent = t.expected > 0 ? (t.progress / t.expected) * 100 : 0;
          const cappedPercent = Math.min(100, Math.max(0, percent));
          totalProgressPercent += cappedPercent;

          if (cappedPercent >= 100) {
            statusCounts.completed++;
          } else if (cappedPercent >= 50) {
            statusCounts.onTrack++;
          } else {
            statusCounts.atRisk++;
          }

          const nameStr = t.programs?.kegiatan 
            ? (t.programs.kegiatan.length > 20 ? t.programs.kegiatan.substring(0, 20) + '...' : t.programs.kegiatan)
            : 'Unknown';

          barData.push({
            name: nameStr,
            progress: Math.round(cappedPercent),
            metric: t.metric
          });
        });
        
        const avgProgress = targets.length > 0 ? Math.round(totalProgressPercent / targets.length) : 0;
        
        setStats({
          programs: programSet.size,
          metrics: targets.length,
          progress: avgProgress,
          loaded: true,
          statusCounts,
          barData
        });
      } catch(err) {
        console.error(err);
      }
    };
    
    fetchStats();
    
    // Add polling as a fallback since postgres_changes requires publication enabled in DB
    const pollInterval = setInterval(() => {
      fetchStats();
    }, 3000);

    if (checkSupabaseConfig()) {
      targetsSubscription = supabase.channel('public-targets-changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'targets' }, () => {
          fetchStats(); // Refetch stats when targets change
        })
        .subscribe();
    }

    return () => {
      clearInterval(pollInterval);
      if (targetsSubscription) {
        supabase.removeChannel(targetsSubscription);
      }
    };
  }, []);

  const pieData = [
    { name: 'Selesai', value: stats.statusCounts.completed },
    { name: 'Berjalan Cukup', value: stats.statusCounts.onTrack },
    { name: 'Perlu Perhatian', value: stats.statusCounts.atRisk },
  ];
  const COLORS = ['#22c55e', '#eab308', '#ef4444']; // green, yellow, red

  return (
    <div className="min-h-screen bg-[#0f172a] font-sans selection:bg-red-500/30 overflow-hidden relative">
      {/* Animated Background Elements */}
      <div className="absolute top-[-10%] md:top-[-20%] left-[30%] w-[50%] h-[50%] rounded-full bg-red-600/20 blur-[120px] animate-pulse pointer-events-none" style={{ animationDuration: '8s' }}></div>
      <div className="absolute top-[40%] right-[-10%] w-[40%] h-[40%] rounded-full bg-orange-600/10 blur-[120px] animate-pulse pointer-events-none" style={{ animationDuration: '12s' }}></div>
      <div className="absolute bottom-[-10%] left-[20%] w-[30%] h-[30%] rounded-full bg-blue-600/10 blur-[100px] animate-pulse pointer-events-none" style={{ animationDuration: '10s' }}></div>

      {/* Navbar - Glassmorphic */}
      <header className="fixed top-0 left-0 right-0 z-50 transition-all duration-300 bg-[#0f172a]/70 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center gap-3 group cursor-pointer">
              <div className="bg-gradient-to-br from-red-500 to-orange-600 p-2 rounded-xl shadow-lg shadow-red-500/30 transform group-hover:scale-105 transition-all duration-300">
                <Target className="h-6 w-6 text-white" />
              </div>
              <span className="font-display font-bold text-2xl text-white tracking-tight">SIMOPRO</span>
            </div>
            <div className="flex items-center gap-6">
              <Link to="/login" className="inline-flex items-center gap-2 px-5 py-2.5 border border-transparent text-sm font-bold rounded-xl text-white bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-500 hover:to-orange-400 shadow-lg shadow-red-500/25 transform hover:-translate-y-0.5 active:translate-y-0 transition-all">
                Masuk Dasbor <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="relative z-10 pt-20">
        {/* Hero Section */}
        <div className="relative pt-24 pb-20 sm:pt-32 sm:pb-24 lg:pb-32 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-slate-300 text-sm font-medium mb-8 backdrop-blur-sm animate-in fade-in slide-in-from-bottom-4 duration-1000">
            <Sparkles className="h-4 w-4 text-orange-400" />
            <span>Transformasi Manajemen Kinerja</span>
          </div>
          
          <h1 className="text-5xl tracking-tight font-display font-bold text-white sm:text-6xl md:text-7xl lg:text-8xl break-words animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-150">
            <span className="block mb-2">Sistem Monitoring</span>
            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-red-400 via-orange-400 to-red-400 animate-gradient-x">
              Ketercapaian Program
            </span>
          </h1>
          
          <p className="mt-8 max-w-2xl mx-auto text-lg text-slate-400 sm:text-xl leading-relaxed animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-300">
            Pantau, evaluasi, dan akselerasi capaian program organisasi Anda secara real-time. Hadirkan transparansi visual penuh kendali.
          </p>
          
          <div className="mt-10 max-w-md mx-auto sm:flex sm:justify-center gap-4 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-500">
            <Link to="/login" className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-4 border border-transparent text-base font-bold rounded-2xl text-white bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-500 hover:to-orange-400 shadow-xl shadow-red-500/25 md:text-lg transition-all transform hover:-translate-y-1">
              Mulai Sekarang <ArrowRight className="h-5 w-5" />
            </Link>
            <a href="#fitur" className="mt-4 sm:mt-0 w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-4 border border-slate-700 hover:bg-slate-800/50 text-base font-bold rounded-2xl text-slate-300 md:text-lg transition-all backdrop-blur-sm">
              Pelajari Fitur
            </a>
          </div>

          <div className="mt-20 flex flex-col items-center gap-10">
             <div className="flex flex-col lg:flex-row w-full gap-10 bg-white/[0.02] border border-white/5 rounded-3xl p-8 lg:p-12 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-700 backdrop-blur-sm text-left">
               <div className="flex-1 w-full max-w-sm">
                 <h3 className="text-2xl font-display font-bold text-white mb-6">Status Capaian Organisasi</h3>
                 {stats.loaded ? (
                   <div className="w-full h-64 relative">
                     {stats.metrics > 0 ? (
                       <ResponsiveContainer width="100%" height="100%">
                          <RechartsPieChart>
                            <Pie
                              data={pieData}
                              cx="50%"
                              cy="50%"
                              innerRadius={60}
                              outerRadius={80}
                              paddingAngle={5}
                              dataKey="value"
                              stroke="none"
                            >
                              {pieData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip 
                              contentStyle={{ borderRadius: '12px', border: 'none', backgroundColor: 'rgba(15, 23, 42, 0.95)', color: '#fff', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)' }}
                              itemStyle={{ color: '#e2e8f0' }}
                            />
                          </RechartsPieChart>
                       </ResponsiveContainer>
                     ) : (
                       <div className="flex w-full h-full items-center justify-center text-slate-500 italic flex-col gap-2">
                         <BarChartIcon className="w-8 h-8 opacity-50" />
                         <p>Data target belum tersedia</p>
                       </div>
                     )}
                   </div>
                 ) : (
                   <div className="w-full h-64 flex items-center justify-center">
                      <div className="w-10 h-10 border-4 border-slate-700 border-t-red-500 rounded-full animate-spin"></div>
                   </div>
                 )}
                 {stats.loaded && stats.metrics === 0 && !stats.error && (
                   <div className="text-yellow-400 text-sm mt-4 p-4 border border-yellow-500/20 rounded-xl bg-yellow-500/10">
                     <p className="font-bold mb-1">Data kosong atau diblokir oleh Supabase.</p>
                     <p>Untuk menampilkan data tanpa login, jalankan SQL ini di Supabase Anda:</p>
                     <code className="block mt-2 text-xs bg-black/50 p-2 rounded text-left">
                       CREATE POLICY "Allow public read access programs" ON programs FOR SELECT TO anon USING (true);<br/>
                       CREATE POLICY "Allow public read access targets" ON targets FOR SELECT TO anon USING (true);
                     </code>
                   </div>
                 )}
                 {stats.error && (
                   <div className="text-red-400 text-sm mt-4 p-4 border border-red-500/20 rounded-xl bg-red-500/10">
                     Gagal memuat data: {stats.error}. Pastikan tabel di set ke public read di Supabase.
                   </div>
                 )}
               </div>
               
               <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-6">
                   <div className="flex flex-col p-6 rounded-2xl bg-white/[0.03] border border-white/10 hover:bg-white/[0.06] transition-colors">
                      <span className="text-3xl font-display font-bold text-transparent bg-clip-text bg-gradient-to-r from-red-400 to-orange-400 mb-2">
                        {stats.loaded ? stats.programs : <div className="h-8 w-16 bg-white/10 animate-pulse rounded-md"></div>}
                      </span>
                      <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Program Aktif</span>
                   </div>
                   
                   <div className="flex flex-col p-6 rounded-2xl bg-white/[0.03] border border-white/10 hover:bg-white/[0.06] transition-colors">
                      <span className="text-3xl font-display font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-400 mb-2">
                        {stats.loaded ? stats.metrics : <div className="h-8 w-16 bg-white/10 animate-pulse rounded-md"></div>}
                      </span>
                      <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Target / Indikator</span>
                   </div>

                   <div className="flex flex-col p-6 rounded-2xl bg-white/[0.03] border border-white/10 hover:bg-white/[0.06] transition-colors sm:col-span-2">
                      <div className="flex items-end justify-between mb-2">
                        <span className="text-4xl font-display font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-400">
                          {stats.loaded ? `${stats.progress}%` : <div className="h-10 w-24 bg-green-500/20 animate-pulse rounded-md inline-block"></div>}
                        </span>
                        <Activity className="h-8 w-8 text-green-500/50 mb-1" />
                      </div>
                      <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Rata-rata Capaian</span>
                      {stats.loaded && (
                        <div className="w-full h-2 bg-slate-800 rounded-full mt-4 overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-green-500 to-emerald-400 rounded-full" style={{ width: `${stats.progress}%` }}></div>
                        </div>
                      )}
                   </div>
               </div>
             </div>

             {/* Bar Chart Section */}
             {stats.loaded && stats.barData.length > 0 && (
               <div className="w-full bg-white/[0.02] border border-white/5 rounded-3xl p-8 lg:p-12 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-800 backdrop-blur-sm text-left">
                  <h3 className="text-2xl font-display font-bold text-white mb-8">Ketercapaian Semua Target</h3>
                  <div className="w-full h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={stats.barData}
                        margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ffffff1a" />
                        <XAxis dataKey="name" tick={{fontSize: 12, fill: '#94a3b8'}} axisLine={false} tickLine={false} />
                        <YAxis tick={{fontSize: 12, fill: '#94a3b8'}} axisLine={false} tickLine={false} max={100} domain={[0, 100]} tickFormatter={(val) => `${val}%`} />
                        <Tooltip 
                          cursor={{fill: '#ffffff1a'}}
                          contentStyle={{ borderRadius: '12px', border: 'none', backgroundColor: 'rgba(15, 23, 42, 0.95)', color: '#fff', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)' }}
                          itemStyle={{ color: '#e2e8f0' }}
                          formatter={(value: number, name: string, props: any) => [`${value}%`, name]}
                          labelStyle={{ color: '#fff', fontWeight: 'bold', marginBottom: '4px' }}
                        />
                        <Bar dataKey="progress" name="Pencapaian (%)" fill="#3b82f6" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                           {stats.barData.map((entry, index) => (
                             <Cell key={`cell-${index}`} fill={entry.progress >= 100 ? '#22c55e' : entry.progress >= 50 ? '#eab308' : '#ef4444'} />
                           ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
               </div>
             )}
          </div>
        </div>

        {/* Features Section */}
        <div id="fitur" className="py-24 relative z-10 bg-gradient-to-b from-transparent to-[#0a0f1c]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">Dirancang untuk Presisi</h2>
              <p className="text-slate-400 max-w-2xl mx-auto">Kami menyediakan alat yang kuat untuk memastikan setiap indikator program tercapai sesuai jalur waktu yang telah Anda tetapkan.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Feature Card 1 */}
              <div className="group bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 p-8 rounded-[2rem] backdrop-blur-sm transition-all duration-300 hover:-translate-y-2">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-red-500/20 to-orange-500/20 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Activity className="h-7 w-7 text-red-400" />
                </div>
                <h3 className="text-xl font-display font-bold text-white mb-3">Capaian Real-time</h3>
                <p className="text-slate-400 text-sm leading-relaxed">Pantau terus perkembangan metrik. Validasi pencapaian target Anda seketika melalui visualisasi data analitik yang disajikan interaktif.</p>
              </div>

              {/* Feature Card 2 */}
              <div className="group bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 p-8 rounded-[2rem] backdrop-blur-sm transition-all duration-300 hover:-translate-y-2">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Target className="h-7 w-7 text-blue-400" />
                </div>
                <h3 className="text-xl font-display font-bold text-white mb-3">Manajemen Tepat Sasaran</h3>
                <p className="text-slate-400 text-sm leading-relaxed">Tetapkan serta ukur target program ke dalam rentang waktu terarah, mendukung analisis pencapaian Jangka Pendek, Menengah, maupun Panjang.</p>
              </div>

              {/* Feature Card 3 */}
              <div className="group bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 p-8 rounded-[2rem] backdrop-blur-sm transition-all duration-300 hover:-translate-y-2">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-500/20 to-amber-500/20 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Zap className="h-7 w-7 text-orange-400" />
                </div>
                <h3 className="text-xl font-display font-bold text-white mb-3">Laporan Komprehensif</h3>
                <p className="text-slate-400 text-sm leading-relaxed">Hasilkan laporan kinerja dan presentasi perkembangan secara instan. Semua tersaji apik untuk kebutuhan pengambilan keputusan pimpinan.</p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10 bg-[#0a0f1c] py-12 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <Target className="h-6 w-6 text-slate-500" />
            <span className="font-display font-bold text-lg text-slate-500 tracking-tight">SIMOPRO</span>
          </div>
          <div className="flex items-center gap-6 text-sm font-medium text-slate-500 bg-white/5 px-4 py-2 rounded-full border border-white/10">
             created by @kusnadi_igf, version 01.0.126
          </div>
          <p className="text-slate-600 text-sm">
            &copy; {new Date().getFullYear()} Hak Cipta Dilindungi.
          </p>
        </div>
      </footer>
    </div>
  );
}
