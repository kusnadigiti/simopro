import { useState, useEffect } from 'react';
import { Download, Printer, PieChart, BarChart2, TrendingUp, CheckCircle, AlertTriangle, Clock, FileText } from 'lucide-react';
import { supabase, checkSupabaseConfig } from '../../lib/supabase';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart as RechartsPieChart,
  Pie,
  Cell
} from 'recharts';
import Swal from 'sweetalert2';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import autoTable from 'jspdf-autotable';

interface ProgramRKJM {
  id: string;
  kegiatan: string;
  program: string;
  komponen?: string;
}

interface TargetItem {
  id: string;
  program_id: string;
  programs?: ProgramRKJM;
  metric: string;
  progress: number;
  expected: number;
}

export default function LaporanPage() {
  const [targets, setTargets] = useState<TargetItem[]>([]);
  const [categories, setCategories] = useState<{name: string}[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [loading, setLoading] = useState(true);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isGeneratingDataPdf, setIsGeneratingDataPdf] = useState(false);
  const isConfigured = checkSupabaseConfig();

  useEffect(() => {
    fetchCategories();
    fetchData();
  }, []);

  const fetchCategories = async () => {
    if (!isConfigured) return;
    const { data } = await supabase.from('program_categories').select('name').order('name');
    if (data) setCategories(data);
  };

  const fetchData = async () => {
    if (!isConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);

    const { data: tData, error } = await supabase
      .from('targets')
      .select(`
        *,
        programs ( id, kegiatan, program, komponen )
      `);

    if (error) {
      let errMsg = error.message;
      if (errMsg.includes('schema cache')) {
        errMsg = 'Tabel targets belum tersedia.';
      }
      Swal.fire('Error', 'Gagal mengambil data laporan: ' + errMsg, 'error');
    } else if (tData) {
      setTargets(tData as unknown as TargetItem[]);
    }
    setLoading(false);
  };

  const handlePrint = () => {
    window.print();
  };

  const filteredTargets = selectedCategory === 'Semua' 
    ? targets 
    : targets.filter(t => t.programs?.komponen === selectedCategory);

  const handleDownloadPdf = async () => {
    const element = document.getElementById('report-content');
    if (!element) {
      Swal.fire('Error', 'Elemen tidak ditemukan', 'error');
      return;
    }
    
    setIsGeneratingPdf(true);
    try {
      const canvas = await html2canvas(element, { 
        scale: 1.5, // Less scale to prevent memory issues or out of bounds
        useCORS: true,
        backgroundColor: '#ffffff',
        // Instead of removing overflow, use scrollHeight to capture the full inner element
        windowWidth: element.scrollWidth,
        windowHeight: element.scrollHeight
      });
      const data = canvas.toDataURL('image/png');
      
      // Use landscape or portrait depending on width/height ratio
      const orientation = canvas.width > canvas.height ? 'l' : 'p';
      const pdf = new jsPDF(orientation, 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      const margin = 10;
      const titleHeight = 25;
      
      // Calculate scaling to fit width
      const imgWidthStr = pdfWidth - (margin * 2);
      let imgHeightStr = (canvas.height * imgWidthStr) / canvas.width;
      
      // If it exceeds page height, shrink it to fit
      if (imgHeightStr > (pdfHeight - titleHeight - margin)) {
        imgHeightStr = pdfHeight - titleHeight - margin;
        const shrunkWidth = (canvas.width * imgHeightStr) / canvas.height;
        // Center the shrunken image
      }
      
      pdf.setFontSize(16);
      pdf.setTextColor(20);
      pdf.text('Laporan Chart Ketercapaian RKJM', margin, 15);
      
      pdf.setFontSize(11);
      pdf.setTextColor(100);
      pdf.text(`Kategori Program: ${selectedCategory}`, margin, 22);
      pdf.text(`Dicetak pada: ${new Date().toLocaleDateString('id-ID')}`, margin, 28);
      
      pdf.addImage(data, 'PNG', margin, 35, imgWidthStr, imgHeightStr);
      pdf.save(`Laporan_Chart_RKJM_${selectedCategory}.pdf`);
    } catch (err) {
      console.error('Failed to generate chart PDF', err);
      // Fallback
      window.print();
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleDownloadDataPdf = () => {
    setIsGeneratingDataPdf(true);
    try {
      const doc = new jsPDF('l', 'mm', 'a4'); // Landscape for more horizontal room
      
      doc.setFontSize(11);
      doc.setTextColor(100);
      doc.text(`Kategori Program: ${selectedCategory}`, 14, 14);
      
      doc.setFontSize(16);
      doc.setTextColor(20);
      doc.text('Laporan Data Program dan Target RKJM', 14, 22);
      
      doc.setFontSize(11);
      doc.setTextColor(100);
      doc.text(`Dicetak pada: ${new Date().toLocaleDateString('id-ID')}`, 14, 28);
      
      const tableColumn = ["No", "Kategori", "Program", "Kegiatan", "Target/Indikator", "Progress", "Expected", "Capaian (%)"];
      const tableRows: any[] = [];
      
      filteredTargets.forEach((t, index) => {
        const percent = t.expected > 0 ? ((t.progress / t.expected) * 100).toFixed(1) : "0.0";
        const programData = [
          index + 1,
          t.programs?.komponen || '-',
          t.programs?.program || '-',
          t.programs?.kegiatan || '-',
          t.metric || '-',
          t.progress.toString(),
          t.expected.toString(),
          `${percent}%`
        ];
        tableRows.push(programData);
      });
      
      autoTable(doc, {
        head: [tableColumn],
        body: tableRows,
        startY: 35,
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [220, 38, 38], textColor: 255 },
        columnStyles: {
          0: { cellWidth: 10 },
          1: { cellWidth: 35 },
          2: { cellWidth: 45 },
          3: { cellWidth: 50 },
          4: { cellWidth: 50 },
          5: { cellWidth: 25, halign: 'center' },
          6: { cellWidth: 25, halign: 'center' },
          7: { cellWidth: 25, halign: 'center' }
        }
      });
      
      doc.save(`Laporan_Data_RKJM_${selectedCategory.replace(/\\/g, '_')}.pdf`);
    } catch (err) {
      console.error('Failed to generate Data PDF', err);
      Swal.fire('Error', 'Gagal menghasilkan PDF Data', 'error');
    } finally {
      setIsGeneratingDataPdf(false);
    }
  };

  // Calculate metrics
  let totalSuccessRate = 0;
  let activePrograms = new Set();
  let completedMetrics = 0;
  
  let statusCounts = { completed: 0, onTrack: 0, atRisk: 0 };
  let barData: any[] = [];

  if (filteredTargets.length > 0) {
    let totalProgressPercent = 0;

    filteredTargets.forEach(t => {
      activePrograms.add(t.program_id);
      
      const percent = t.expected > 0 ? (t.progress / t.expected) * 100 : 0;
      const cappedPercent = Math.min(100, Math.max(0, percent));
      
      totalProgressPercent += cappedPercent;

      if (cappedPercent >= 100) {
        completedMetrics++;
        statusCounts.completed++;
      } else if (cappedPercent >= 50) {
        statusCounts.onTrack++;
      } else {
        statusCounts.atRisk++;
      }
      
      barData.push({
        name: t.programs?.kegiatan?.substring(0, 20) + (t.programs?.kegiatan && t.programs.kegiatan.length > 20 ? '...' : '') || 'Unknown',
        progress: cappedPercent,
        metric: t.metric
      });
    });

    totalSuccessRate = Math.round(totalProgressPercent / filteredTargets.length);
  }

  const COLORS = ['#22c55e', '#eab308', '#ef4444'];
  const pieData = [
    { name: 'Selesai', value: statusCounts.completed },
    { name: 'Berjalan Cukup', value: statusCounts.onTrack },
    { name: 'Perlu Perhatian', value: statusCounts.atRisk },
  ];

  return (
    <div className="h-full flex flex-col animate-in fade-in zoom-in-95 duration-500">
      <div className="sm:flex sm:items-center sm:justify-between mb-8 print:hidden items-end">
        <div className="mb-4 sm:mb-0">
          <h1 className="text-3xl font-display font-bold tracking-tight text-gray-900">Laporan Ketercapaian</h1>
          <p className="mt-2 text-sm text-gray-500">Ringkasan kemajuan Target Tahunan RKJM.</p>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-shrink-0">
            <select 
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="block w-full border border-gray-300 rounded-xl shadow-sm py-2.5 px-3 focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm bg-white/80 backdrop-blur"
              title="Filter Kategori"
            >
              <option value="Semua">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.name} value={c.name}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button 
              onClick={handlePrint}
              className="inline-flex items-center justify-center rounded-xl border border-gray-200/50 bg-white/80 backdrop-blur px-5 py-2.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 hover:shadow-md transition-all active:scale-[0.98]"
            >
              <Printer className="-ml-1 mr-2 h-5 w-5 text-gray-400" />
              Cetak
            </button>
            <button 
              onClick={handleDownloadPdf}
              disabled={isGeneratingPdf}
              className={`inline-flex items-center justify-center rounded-xl border border-gray-200/50 bg-white/80 backdrop-blur px-5 py-2.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 hover:shadow-md transition-all active:scale-[0.98] ${isGeneratingPdf ? 'opacity-70 cursor-not-allowed' : ''}`}
            >
              {isGeneratingPdf ? (
                <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              ) : (
                <Download className="-ml-1 mr-2 h-5 w-5 text-gray-400" />
              )}
              {isGeneratingPdf ? 'Memproses...' : 'Unduh Chart'}
            </button>
            <button 
              onClick={handleDownloadDataPdf}
              disabled={isGeneratingDataPdf}
              className={`inline-flex items-center justify-center rounded-xl border border-transparent bg-gradient-to-r from-red-600 to-orange-500 px-5 py-2.5 text-sm font-medium text-white shadow-lg shadow-red-500/30 hover:scale-[1.02] active:scale-[0.98] transition-all ${isGeneratingDataPdf ? 'opacity-70 cursor-not-allowed' : ''}`}
            >
              {isGeneratingDataPdf ? (
                <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              ) : (
                <FileText className="-ml-1 mr-2 h-5 w-5" />
              )}
              {isGeneratingDataPdf ? 'Memproses...' : 'Unduh Data'}
            </button>
          </div>
        </div>
      </div>

      {/* Header Print Only */}
      <div className="hidden print:block mb-8 text-center pt-8">
        <h1 className="text-3xl font-display font-bold">Laporan Ketercapaian RKJM</h1>
        <p className="text-lg text-gray-600 font-semibold mt-2 mb-1">Kategori Program: {selectedCategory}</p>
        <p className="text-gray-500 font-medium">Dicetak pada {new Date().toLocaleDateString('id-ID')}</p>
      </div>

      {loading ? (
        <div className="flex-1 flex flex-col items-center justify-center">
           <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500 mb-4"></div>
           <p className="text-gray-500 font-medium animate-pulse">Memuat visualisasi data...</p>
        </div>
      ) : filteredTargets.length === 0 ? (
        <div className="bg-white/60 backdrop-blur-xl shadow-xl shadow-gray-200/40 border border-white rounded-3xl p-12 text-center flex-1 flex flex-col items-center justify-center transform transition-all hover:scale-[1.01]">
          <div className="p-6 bg-red-50 rounded-full mb-6">
            <PieChart className="h-16 w-16 text-red-300" />
          </div>
          <h3 className="text-2xl font-display font-bold text-gray-900">Data Belum Tersedia</h3>
          <p className="mt-3 text-gray-500 max-w-md mx-auto text-lg">
            Belum ada target yang sesuai dengan kategori ini. Silakan ubah filter kategori atau tambahkan data target baru.
          </p>
        </div>
      ) : (
        <div id="report-content" className="flex-1 overflow-y-auto pb-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white/70 backdrop-blur-md shadow-xl shadow-gray-200/40 border border-white rounded-3xl p-6 flex items-center transition-transform hover:-translate-y-1 duration-300">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-500 text-white shadow-lg shadow-blue-500/30 mr-5">
                <TrendingUp className="h-7 w-7" />
              </div>
              <div>
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Tingkat Kesuksesan</p>
                <div className="flex items-baseline mt-1">
                  <span className="text-4xl font-display font-bold text-gray-900">{totalSuccessRate}%</span>
                </div>
              </div>
            </div>
            
            <div className="bg-white/70 backdrop-blur-md shadow-xl shadow-gray-200/40 border border-white rounded-3xl p-6 flex items-center transition-transform hover:-translate-y-1 duration-300">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 text-white shadow-lg shadow-purple-500/30 mr-5">
                <BarChart2 className="h-7 w-7" />
              </div>
              <div>
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Total Program Aktif</p>
                <div className="flex items-baseline mt-1">
                  <span className="text-4xl font-display font-bold text-gray-900">{activePrograms.size}</span>
                </div>
              </div>
            </div>

            <div className="bg-white/70 backdrop-blur-md shadow-xl shadow-gray-200/40 border border-white rounded-3xl p-6 flex items-center transition-transform hover:-translate-y-1 duration-300">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-400 to-green-500 text-white shadow-lg shadow-green-500/30 mr-5">
                <CheckCircle className="h-7 w-7" />
              </div>
              <div>
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Metrik Selesai</p>
                <div className="flex items-baseline mt-1 gap-2">
                  <span className="text-4xl font-display font-bold text-gray-900">{completedMetrics}</span>
                  <span className="text-sm font-semibold text-gray-400">/ {filteredTargets.length} target</span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 bg-white/70 backdrop-blur-xl shadow-xl shadow-gray-200/40 border border-white rounded-3xl p-8">
              <h3 className="text-xl font-display font-bold text-gray-900 mb-8 border-b border-gray-100 pb-4">Progress Setiap Target</h3>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={barData}
                    margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                    <XAxis dataKey="name" tick={{fontSize: 12, fill: '#6b7280'}} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{fill: '#6b7280'}} axisLine={false} tickLine={false} />
                    <Tooltip 
                      formatter={(value: number) => [`${value}%`, 'Progress']}
                      labelFormatter={(label: string) => `Kegiatan: ${label}`}
                      cursor={{fill: '#f3f4f6', opacity: 0.4}}
                      contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)' }}
                    />
                    <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                    <Bar dataKey="progress" name="Pencapaian (%)" fill="#ef4444" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white/70 backdrop-blur-xl shadow-xl shadow-gray-200/40 border border-white rounded-3xl p-8 flex flex-col items-center">
              <h3 className="text-xl font-display font-bold text-gray-900 mb-6 border-b border-gray-100 pb-4 w-full text-center">Status Pencapaian</h3>
              <div className="h-64 w-full flex justify-center mb-6">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsPieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={65}
                      outerRadius={85}
                      paddingAngle={8}
                      dataKey="value"
                      stroke="none"
                      isAnimationActive={false}
                    >
                      {pieData.map((entry, index) => (
                         <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} style={{ filter: 'drop-shadow(0px 4px 6px rgba(0,0,0,0.1))' }} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)' }} 
                    />
                  </RechartsPieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-auto w-full space-y-4 bg-gray-50/50 p-5 rounded-2xl border border-gray-100/50">
                <div className="flex items-center text-sm font-medium">
                  <span className="w-3 h-3 rounded-full bg-green-500 shadow-sm shadow-green-500/50 mr-3"></span>
                  <span className="text-gray-600 flex-1">Selesai (100%)</span>
                  <span className="font-bold text-gray-900 bg-white px-2 py-0.5 rounded shadow-sm">{statusCounts.completed}</span>
                </div>
                <div className="flex items-center text-sm font-medium">
                  <span className="w-3 h-3 rounded-full bg-yellow-500 shadow-sm shadow-yellow-500/50 mr-3"></span>
                  <span className="text-gray-600 flex-1">Berjalan Cukup (50-99%)</span>
                  <span className="font-bold text-gray-900 bg-white px-2 py-0.5 rounded shadow-sm">{statusCounts.onTrack}</span>
                </div>
                <div className="flex items-center text-sm font-medium">
                  <span className="w-3 h-3 rounded-full bg-red-500 shadow-sm shadow-red-500/50 mr-3"></span>
                  <span className="text-gray-600 flex-1">Perlu Perhatian (&lt;50%)</span>
                  <span className="font-bold text-gray-900 bg-white px-2 py-0.5 rounded shadow-sm">{statusCounts.atRisk}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

