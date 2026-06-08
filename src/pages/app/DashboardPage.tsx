import { useState, useEffect } from 'react';
import { Activity, Target, Layers, ArrowUp, ArrowDown, Clock } from 'lucide-react';
import { supabase, checkSupabaseConfig } from '../../lib/supabase';
import Swal from 'sweetalert2';

interface TargetItem {
  id: string;
  metric: string;
  progress: number;
  expected: number;
  created_at: string;
  programs: {
    kegiatan: string;
    program: string;
  };
}

export default function DashboardPage() {
  const [totalPrograms, setTotalPrograms] = useState(0);
  const [targetTercapai, setTargetTercapai] = useState(0);
  const [avgProgress, setAvgProgress] = useState(0);
  const [recentTargets, setRecentTargets] = useState<TargetItem[]>([]);
  const [topTargets, setTopTargets] = useState<TargetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const isConfigured = checkSupabaseConfig();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    if (!isConfigured) {
      setLoading(false);
      return;
    }
    
    setLoading(true);

    try {
      // 1. Fetch total programs
      const { count: programsCount, error: pError } = await supabase
        .from('programs')
        .select('*', { count: 'exact', head: true });
        
      if (!pError && programsCount !== null) {
        setTotalPrograms(programsCount);
      }

      // 2. Fetch targets to calculate progress & achievement
      const { data: targetsData, error: tError } = await supabase
        .from('targets')
        .select(`
          id,
          metric,
          progress,
          expected,
          created_at,
          programs (
            kegiatan,
            program
          )
        `)
        .order('created_at', { ascending: false });

      if (tError) throw tError;

      if (targetsData && targetsData.length > 0) {
        let tercapai = 0;
        let totalPercent = 0;
        
        const typedTargets = targetsData as unknown as TargetItem[];
        setRecentTargets(typedTargets.slice(0, 5)); // Take top 5 recent
        
        typedTargets.forEach(t => {
          const percent = t.expected > 0 ? (t.progress / t.expected) * 100 : 0;
          const cappedPercent = Math.min(100, Math.max(0, percent));
          
          totalPercent += cappedPercent;
          
          if (cappedPercent >= 100) {
            tercapai++;
          }
        });
        
        setTargetTercapai(tercapai);
        setAvgProgress(Math.round(totalPercent / typedTargets.length));

        // Sort targets by progress percent (descending) to get "Top Targets" in progress
        const sortedByProgress = [...typedTargets].sort((a, b) => {
           const pA = a.expected > 0 ? (a.progress / a.expected) * 100 : 0;
           const pB = b.expected > 0 ? (b.progress / b.expected) * 100 : 0;
           return pB - pA;
        });

        // Filter out completed ones, or just show top 5 nearest to completion
        setTopTargets(sortedByProgress.slice(0, 5));
      }

    } catch (error: any) {
      console.error('Error fetching dashboard data', error);
      Swal.fire('Error', 'Gagal memuat data dashboard: ' + (error.message || 'Error tidak diketahui'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const stats = [
    { name: 'Total Program', stat: totalPrograms.toString(), icon: Layers, color: 'from-blue-500 to-cyan-400', shadow: 'shadow-blue-500/20' },
    { name: 'Target Tercapai', stat: targetTercapai.toString(), icon: Target, color: 'from-emerald-500 to-teal-400', shadow: 'shadow-emerald-500/20' },
    { name: 'Rata-rata Progress', stat: `${avgProgress}%`, icon: Activity, color: 'from-orange-500 to-red-400', shadow: 'shadow-orange-500/20' },
  ];

  if (loading) {
    return <div className="h-full flex items-center justify-center p-8"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500"></div></div>;
  }

  return (
    <div className="h-full flex flex-col space-y-8 animate-in fade-in zoom-in-95 duration-500">
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-slate-900 to-[#0f172a] p-8 sm:p-10 text-white shadow-xl shadow-slate-200/50">
        <div className="absolute top-0 right-0 w-64 h-64 bg-red-500/20 rounded-full blur-[80px] -translate-y-1/2 translate-x-1/2"></div>
        <div className="relative z-10">
          <h1 className="text-3xl sm:text-4xl font-display font-bold tracking-tight mb-2">Dashboard Monitor</h1>
          <p className="text-slate-400 text-lg max-w-2xl">Ringkasan cepat performansi organisasi Anda pencapaian program di periode berjalan saat ini.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((item) => (
          <div key={item.name} className="group relative overflow-hidden rounded-[2rem] bg-white p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 flex items-center transition-all duration-300 hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] hover:-translate-y-1">
            <div className={`rounded-2xl bg-gradient-to-br ${item.color} p-4 mr-5 shadow-lg ${item.shadow} group-hover:scale-110 transition-transform duration-300`}>
              <item.icon className="h-7 w-7 text-white" strokeWidth={2} />
            </div>
            <div>
              <p className="truncate text-xs font-bold text-slate-400 uppercase tracking-wider">{item.name}</p>
              <p className="text-3xl font-display font-bold text-slate-800 mt-1 leading-none">{item.stat}</p>
            </div>
            <div className="absolute top-0 right-0 p-4 opacity-10 transform translate-x-4 -translate-y-4 group-hover:opacity-20 transition-opacity">
              <item.icon className="h-24 w-24" />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="bg-white border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-[2rem] p-8 hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-shadow">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-2.5 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-xl shadow-lg shadow-indigo-500/20">
              <Activity className="h-5 w-5 text-white" />
            </div>
            <h3 className="text-xl font-display font-bold text-slate-800">Target Mendekati Selesai</h3>
          </div>
          {topTargets.length === 0 ? (
             <div className="flex flex-col items-center justify-center py-12 text-center">
               <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                 <Activity className="h-8 w-8 text-slate-300" />
               </div>
               <p className="text-sm font-medium text-slate-500">Belum ada data target.</p>
             </div>
          ) : (
            <div className="space-y-6">
              {topTargets.map((t, idx) => {
                const percent = t.expected > 0 ? Math.min(100, Math.max(0, (t.progress / t.expected) * 100)) : 0;
                return (
                  <div key={idx} className="flex flex-col group">
                    <div className="flex justify-between items-end mb-3">
                      <div className="flex flex-col">
                        <span className="text-slate-800 font-semibold font-display tracking-wide">{t.metric}</span>
                        <span className="text-slate-400 text-xs mt-0.5">{t.programs?.kegiatan}</span>
                      </div>
                      <span className="text-slate-800 font-bold font-display px-2 py-1 bg-slate-50 rounded-lg text-sm">{Math.round(percent)}%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden shadow-inner">
                      <div 
                        className={`h-full rounded-full transition-all duration-1000 ease-out bg-gradient-to-r ${
                          percent >= 100 ? 'from-emerald-400 to-teal-500' : 
                          percent >= 50 ? 'from-amber-400 to-orange-500' : 
                          'from-red-400 to-rose-500'
                        }`} 
                        style={{ width: `${percent}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-[2rem] p-8 hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-shadow">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-2.5 bg-gradient-to-br from-rose-500 to-pink-500 rounded-xl shadow-lg shadow-rose-500/20">
              <Clock className="h-5 w-5 text-white" />
            </div>
            <h3 className="text-xl font-display font-bold text-slate-800">Pembaruan Target Terbaru</h3>
          </div>
          {recentTargets.length === 0 ? (
             <div className="flex flex-col items-center justify-center py-12 text-center">
               <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                 <Clock className="h-8 w-8 text-slate-300" />
               </div>
               <p className="text-sm font-medium text-slate-500">Belum ada pembaruan.</p>
             </div>
          ) : (
            <ul className="space-y-4">
              {recentTargets.map((t, idx) => {
                 const date = new Date(t.created_at);
                 return (
                   <li key={idx} className="p-4 rounded-2xl bg-white border border-slate-100 hover:border-slate-200 shadow-sm hover:shadow-md transition-all flex justify-between items-center group">
                     <div className="flex items-center gap-4">
                       <div className="p-2.5 rounded-xl bg-slate-50 text-slate-400 group-hover:text-rose-500 group-hover:bg-rose-50 transition-colors">
                         <Target className="w-5 h-5" />
                       </div>
                       <div className="flex flex-col">
                         <span className="text-slate-800 font-semibold font-display tracking-wide">{t.metric}</span>
                         <span className="text-slate-400 text-xs mt-0.5 max-w-[200px] sm:max-w-[250px] truncate">{t.programs?.kegiatan}</span>
                       </div>
                     </div>
                     <div className="flex flex-col items-end">
                       <span className="text-xs font-semibold px-3 py-1.5 bg-slate-50 text-slate-500 rounded-xl border border-slate-100">
                         {date.toLocaleDateString('id-ID', { month: 'short', day: 'numeric' })}
                       </span>
                     </div>
                   </li>
                 )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
