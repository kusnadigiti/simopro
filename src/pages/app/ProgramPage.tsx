import { useState, useEffect } from 'react';
import { Plus, Search, Edit2, Trash2, Calendar, Settings } from 'lucide-react';
import { supabase, checkSupabaseConfig } from '../../lib/supabase';
import Swal from 'sweetalert2';

interface ProgramRKJM {
  id: string;
  no: number;
  komponen: string;
  program: string;
  kegiatan: string;
  indikator: string;
  target_2026?: string;
  target_2027?: string;
  target_2028?: string;
  target_2029?: string;
  targets_data?: Record<string, string>;
  created_at: string;
}

export default function ProgramPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [programs, setPrograms] = useState<ProgramRKJM[]>([]);
  const [categories, setCategories] = useState<{name: string}[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [appYears, setAppYears] = useState<string[]>(['2026', '2027', '2028', '2029']);
  const itemsPerPage = 5;
  const isConfigured = checkSupabaseConfig();

  useEffect(() => {
    fetchYears();
    fetchCategories();
    fetchPrograms();
  }, []);

  const fetchCategories = async () => {
    if (!isConfigured) return;
    const { data, error } = await supabase.from('program_categories').select('name').order('name');
    if (error && (error.message.includes('relation "public.program_categories" does not exist') || error.message.includes('schema cache'))) {
        Swal.fire({
          title: 'Update Database Diperlukan',
          html: `Tabel <b>program_categories</b> belum tersedia.<br><br>Pembaruan fitur kategori memerlukan script SQL berikut dijalankan di <a href="https://supabase.com/dashboard" target="_blank" class="text-blue-500 hover:underline">SQL Editor Supabase Anda</a>:<br><br><pre class="text-left text-xs bg-gray-100 p-3 rounded mt-2 overflow-x-auto text-gray-800">CREATE TABLE IF NOT EXISTS program_categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
ALTER TABLE program_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow authenticated full access program_categories" ON program_categories FOR ALL TO authenticated USING (true);
NOTIFY pgrst, 'reload schema';</pre>`,
          icon: 'info',
        });
    } else if (data) {
      setCategories(data);
    }
  };

  const fetchYears = async () => {
    if (!isConfigured) return;
    try {
      const { data, error } = await supabase.from('app_settings').select('data').eq('id', 'general').single();
      if (data && data.data && data.data.years) {
        setAppYears(data.data.years);
      }
    } catch (err) {
      console.warn("Could not fetch app_settings, schema might need update.");
    }
  };

  const saveYears = async (newYears: string[]) => {
    if (!isConfigured) {
      setAppYears(newYears);
      return;
    }
    try {
      const { error } = await supabase.from('app_settings')
        .upsert({ id: 'general', data: { years: newYears } });
      if (error) throw error;
      setAppYears(newYears);
    } catch (err) {
      Swal.fire('Error', 'Gagal menyimpan tahun: pastikan Anda telah menjalankan supabase_schema.sql terbaru di SQL Editor Supabase!', 'error');
      setAppYears(newYears); // Update state anyway to show it dynamically in UI
    }
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const fetchPrograms = async () => {
    if (!isConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase
      .from('programs')
      .select('*')
      .order('no', { ascending: true });

    if (error) {
      let errMsg = error.message;
      if (errMsg.includes('schema cache') || errMsg.includes('does not exist') || errMsg.includes('column "no" does not exist')) {
        errMsg = 'Tabel programs belum sesuai / belum tersedia. Silakan jalankan script terbaru di file supabase_schema.sql pada SQL Editor Supabase Anda.';
      }
      Swal.fire('Error', 'Gagal mengambil data program: ' + errMsg, 'error');
    } else if (data) {
      // Map old target fields to targets_data if targets_data doesn't exist
      const mappedData = data.map((p: any) => {
        if (!p.targets_data) {
          p.targets_data = {};
          if (p.target_2026) p.targets_data['2026'] = p.target_2026;
          if (p.target_2027) p.targets_data['2027'] = p.target_2027;
          if (p.target_2028) p.targets_data['2028'] = p.target_2028;
          if (p.target_2029) p.targets_data['2029'] = p.target_2029;
        }
        return p as ProgramRKJM;
      });
      setPrograms(mappedData);
    }
    setLoading(false);
  };

  const showManageYearsModal = async () => {
    const { value: formValues } = await Swal.fire({
      title: 'Kelola Tahun Target',
      html: `
        <div class="text-left mb-4">
          <p class="text-sm text-gray-500 mb-2">Masukkan tahun dipisahkan dengan koma (contoh: 2026, 2027, 2028)</p>
          <input id="swal-input-years" class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm" placeholder="2026, 2027, 2028" value="${appYears.join(', ')}">
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'Simpan',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#dc2626',
      preConfirm: () => {
        const val = (document.getElementById('swal-input-years') as HTMLInputElement).value;
        const parsed = val.split(',').map(y => y.trim()).filter(y => y.length > 0);
        if (parsed.length === 0) {
          Swal.showValidationMessage('Minimal harus ada 1 tahun');
          return false;
        }
        return parsed;
      }
    });

    if (formValues) {
      await saveYears(formValues);
      Swal.fire('Tersimpan!', 'Tahun target berhasil diperbarui.', 'success');
      // Re-fetch to rerender
      fetchPrograms();
    }
  };

  const showProgramModal = async (program?: ProgramRKJM) => {
    const isEdit = !!program;
    
    // Generate inputs for dynamic years
    const yearInputsHtml = appYears.map(year => {
      const val = program?.targets_data?.[year] || '';
      return `
        <div class="col-span-2 sm:col-span-1">
          <label class="block text-xs text-gray-500">${year}</label>
          <input id="swal-input-t-${year}" class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm" placeholder="Target ${year}" value="${val}">
        </div>
      `;
    }).join('');

    const categoryOptionsHtml = categories.length > 0 
      ? categories.map(c => `<option value="${c.name}" ${program?.komponen === c.name ? 'selected' : ''}>${c.name}</option>`).join('')
      : '';

    const komponenHtml = categories.length > 0 
      ? `
          <div class="col-span-2 sm:col-span-1">
            <label class="block text-sm font-medium text-gray-700">Komponen / Kategori</label>
            <select id="swal-input-komponen" class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm">
              <option value="">Pilih Kategori...</option>
              ${categoryOptionsHtml}
            </select>
          </div>
        `
      : `
          <div class="col-span-2 sm:col-span-1">
            <label class="block text-sm font-medium text-gray-700">Komponen (Bebas)</label>
            <input id="swal-input-komponen" class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm" placeholder="Komponen" value="${program?.komponen || ''}">
            <p class="text-xs text-gray-500 mt-1">Anda bisa menambahkan kategori di menu Kategori Program.</p>
          </div>
        `;

    const { value: formValues } = await Swal.fire({
      title: isEdit ? 'Edit Program RKJM' : 'Tambah Program RKJM',
      width: '800px',
      html: `
        <div class="grid grid-cols-2 gap-4 text-left">
          <div class="col-span-2 sm:col-span-1">
            <label class="block text-sm font-medium text-gray-700">No</label>
            <input type="number" id="swal-input-no" class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm" placeholder="No" value="${program?.no || programs.length + 1}">
          </div>
          ${komponenHtml}
          <div class="col-span-2">
            <label class="block text-sm font-medium text-gray-700">Program</label>
            <input id="swal-input-program" class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm" placeholder="Program" value="${program?.program || ''}">
          </div>
          <div class="col-span-2">
            <label class="block text-sm font-medium text-gray-700">Kegiatan</label>
            <input id="swal-input-kegiatan" class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm" placeholder="Kegiatan" value="${program?.kegiatan || ''}">
          </div>
          <div class="col-span-2">
            <label class="block text-sm font-medium text-gray-700">Indikator</label>
            <input id="swal-input-indikator" class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm" placeholder="Indikator" value="${program?.indikator || ''}">
          </div>
          <div class="col-span-2">
            <label class="block text-sm font-medium text-gray-700 mt-2 border-b pb-1 font-semibold">Target Tahunan</label>
          </div>
          ${yearInputsHtml}
        </div>
      `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: 'Simpan',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#dc2626',
      preConfirm: () => {
        const no = (document.getElementById('swal-input-no') as HTMLInputElement).value;
        const komponen = (document.getElementById('swal-input-komponen') as HTMLInputElement).value;
        const programInput = (document.getElementById('swal-input-program') as HTMLInputElement).value;
        const kegiatan = (document.getElementById('swal-input-kegiatan') as HTMLInputElement).value;
        const indikator = (document.getElementById('swal-input-indikator') as HTMLInputElement).value;
        
        let targetsData: Record<string, string> = {};
        appYears.forEach(year => {
          const val = (document.getElementById(`swal-input-t-${year}`) as HTMLInputElement)?.value;
          if (val) targetsData[year] = val;
        });
        
        if (!komponen || !programInput || !kegiatan || !indikator) {
          Swal.showValidationMessage('Komponen, Program, Kegiatan, dan Indikator wajib diisi');
          return false;
        }
        
        return { 
          no: parseInt(no) || null, 
          komponen, 
          program: programInput, 
          kegiatan, 
          indikator, 
          targets_data: targetsData 
        };
      }
    });

    if (formValues) {
      if (!isConfigured) {
        Swal.fire('Error', 'Supabase belum dikonfigurasi', 'error');
        return;
      }

      setLoading(true);
      if (isEdit && program) {
        const { error } = await supabase
          .from('programs')
          .update(formValues)
          .eq('id', program.id);
          
        if (error) {
          if (error.message.includes('schema cache') || error.message.includes('targets_data')) {
             Swal.fire({
               title: 'Pembaruan Database Diperlukan',
               html: `Fitur tahun dinamis memerlukan sedikit pembaruan pada tabel database awal.<br><br><b>Penting:</b> Buka <a href="https://supabase.com/dashboard" target="_blank" class="text-red-500 hover:underline">SQL Editor Supabase Anda</a> dan jalankan isi dari file <code>supabase_schema.sql</code>, atau minimal jalankan:<br><br><pre class="text-left text-xs bg-gray-100 p-3 rounded mt-2 overflow-x-auto text-gray-800">ALTER TABLE programs ADD COLUMN IF NOT EXISTS targets_data JSONB DEFAULT '{}'::jsonb;
NOTIFY pgrst, 'reload schema';</pre>`,
               icon: 'info'
             });
          } else {
            Swal.fire('Error', 'Gagal memperbarui program: ' + error.message, 'error');
          }
        } else {
          Swal.fire({ title: 'Berhasil', text: 'Program berhasil diperbarui', icon: 'success', timer: 1500 });
          fetchPrograms();
        }
      } else {
        const { error } = await supabase
          .from('programs')
          .insert([formValues]);
          
        if (error) {
          if (error.message.includes('schema cache') || error.message.includes('targets_data')) {
             Swal.fire({
               title: 'Pembaruan Database Diperlukan',
               html: `Fitur tahun dinamis memerlukan sedikit pembaruan pada tabel database awal.<br><br><b>Penting:</b> Buka <a href="https://supabase.com/dashboard" target="_blank" class="text-red-500 hover:underline">SQL Editor Supabase Anda</a> dan jalankan isi dari file <code>supabase_schema.sql</code>, atau minimal jalankan:<br><br><pre class="text-left text-xs bg-gray-100 p-3 rounded mt-2 overflow-x-auto text-gray-800">ALTER TABLE programs ADD COLUMN IF NOT EXISTS targets_data JSONB DEFAULT '{}'::jsonb;
NOTIFY pgrst, 'reload schema';</pre>`,
               icon: 'info'
             });
          } else {
            Swal.fire('Error', 'Gagal menambah program: ' + error.message, 'error');
          }
        } else {
          Swal.fire({ title: 'Berhasil', text: 'Program berhasil ditambahkan', icon: 'success', timer: 1500 });
          fetchPrograms();
        }
      }
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, programName: string) => {
    if (!isConfigured) {
      Swal.fire('Error', 'Supabase belum dikonfigurasi', 'error');
      return;
    }

    const result = await Swal.fire({
      title: 'Hapus Program RKJM?',
      text: `Anda yakin ingin menghapus "${programName}"? Data yang dihapus tidak dapat dikembalikan!`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Ya, hapus!',
      cancelButtonText: 'Batal'
    });

    if (result.isConfirmed) {
      setLoading(true);
      const { error } = await supabase
        .from('programs')
        .delete()
        .eq('id', id);
        
      if (error) {
        Swal.fire('Error', 'Gagal menghapus program: ' + error.message, 'error');
      } else {
        Swal.fire('Terhapus!', 'Program telah dihapus.', 'success');
        fetchPrograms();
      }
      setLoading(false);
    }
  };

  const filteredPrograms = programs.filter(p => {
    const searchLower = searchTerm.toLowerCase();
    const searchTargetsData = p.targets_data ? Object.values(p.targets_data).some(val => String(val).toLowerCase().includes(searchLower)) : false;
    
    return (
      (p.komponen || '').toLowerCase().includes(searchLower) ||
      (p.program || '').toLowerCase().includes(searchLower) ||
      (p.kegiatan || '').toLowerCase().includes(searchLower) ||
      (p.indikator || '').toLowerCase().includes(searchLower) ||
      searchTargetsData
    );
  });
  
  const totalPages = Math.ceil(filteredPrograms.length / itemsPerPage);
  const paginatedPrograms = filteredPrograms.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="h-full flex flex-col animate-in fade-in zoom-in-95 duration-500">
      <div className="sm:flex sm:items-center sm:justify-between mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight text-gray-900">Program RKJM</h1>
          <p className="mt-2 text-sm text-gray-500">Rencana Kerja Jangka Menengah (RKJM) dan Target Tahunan.</p>
        </div>
        <div className="mt-4 sm:flex sm:items-center sm:mt-0 gap-4">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
              <Search className="w-5 h-5 text-gray-400" />
            </div>
            <input
              type="text"
              className="bg-white/80 backdrop-blur border border-white shadow-sm text-gray-900 text-sm rounded-xl focus:ring-red-500 focus:border-red-500 block w-full pl-10 p-2.5 transition-all outline-none"
              placeholder="Cari program / kegiatan..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button
            onClick={() => showManageYearsModal()}
            type="button"
            className="inline-flex items-center justify-center rounded-xl border border-gray-200 bg-white/80 backdrop-blur px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 transition-all sm:w-auto"
          >
            <Calendar className="-ml-1 mr-2 h-5 w-5 text-gray-400" />
            Kelola Tahun
          </button>
          <button
            onClick={() => showProgramModal()}
            type="button"
            className="inline-flex items-center justify-center rounded-xl border border-transparent bg-gradient-to-r from-red-600 to-orange-500 px-5 py-2.5 text-sm font-medium text-white shadow-lg shadow-red-500/30 hover:scale-[1.02] active:scale-[0.98] transition-all sm:w-auto"
          >
            <Plus className="-ml-1 mr-2 h-5 w-5" />
            Tambah Program RKJM
          </button>
        </div>
      </div>

      <div className="bg-white/60 backdrop-blur-xl shadow-xl shadow-gray-200/40 border border-white rounded-3xl flex-1 overflow-hidden flex flex-col">
        <div className="overflow-auto flex-1">
          <table className="min-w-full divide-y divide-gray-200/50 border-collapse table-auto relative">
            <thead className="bg-white/80 backdrop-blur-md sticky top-0 z-10 shadow-sm border-b border-gray-100">
              <tr>
                <th rowSpan={appYears.length > 0 ? 2 : 1} scope="col" className="px-4 py-4 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">No</th>
                <th rowSpan={appYears.length > 0 ? 2 : 1} scope="col" className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider min-w-[150px]">Komponen</th>
                <th rowSpan={appYears.length > 0 ? 2 : 1} scope="col" className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider min-w-[200px]">Program</th>
                <th rowSpan={appYears.length > 0 ? 2 : 1} scope="col" className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider min-w-[200px]">Kegiatan</th>
                <th rowSpan={appYears.length > 0 ? 2 : 1} scope="col" className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider min-w-[200px]">Indikator</th>
                {appYears.length > 0 && (
                  <th colSpan={appYears.length} scope="col" className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider border-b border-gray-100">Target Tahunan</th>
                )}
                <th rowSpan={appYears.length > 0 ? 2 : 1} scope="col" className="px-4 py-4 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">Aksi</th>
              </tr>
              {appYears.length > 0 && (
                <tr>
                  {appYears.map(year => (
                    <th key={year} scope="col" className="px-4 py-2 text-center text-xs font-semibold text-gray-500">{year}</th>
                  ))}
                </tr>
              )}
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading && programs.length === 0 ? (
                <tr>
                  <td colSpan={6 + appYears.length} className="px-6 py-12 text-center text-gray-500 text-sm">
                    <div className="flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500"></div></div>
                  </td>
                </tr>
              ) : paginatedPrograms.length === 0 ? (
                 <tr>
                  <td colSpan={6 + appYears.length} className="px-6 py-12 text-center text-gray-500 text-sm">
                    Belum ada program RKJM yang ditambahkan.
                  </td>
                </tr>
              ) : paginatedPrograms.map((program) => (
                <tr key={program.id} className="hover:bg-white/80 transition-colors">
                  <td className="px-4 py-4 text-center text-sm font-medium text-gray-900 border-x border-gray-100/50">{program.no}</td>
                  <td className="px-4 py-4 text-sm text-gray-700 border-x border-gray-100/50 whitespace-pre-wrap">{program.komponen}</td>
                  <td className="px-4 py-4 text-sm text-gray-700 border-x border-gray-100/50 whitespace-pre-wrap font-medium">{program.program}</td>
                  <td className="px-4 py-4 text-sm text-gray-700 border-x border-gray-100/50 whitespace-pre-wrap">{program.kegiatan}</td>
                  <td className="px-4 py-4 text-sm text-gray-700 border-x border-gray-100/50 whitespace-pre-wrap">{program.indikator}</td>
                  {appYears.map(year => (
                    <td key={year} className="px-4 py-4 text-sm text-center text-gray-600 border-x border-gray-100/50">
                      {program.targets_data?.[year] || '-'}
                    </td>
                  ))}
                  <td className="px-4 py-4 text-center space-x-2 border-x border-gray-100/50">
                    <button onClick={() => showProgramModal(program)} className="text-blue-500 hover:text-blue-600 bg-blue-50/50 hover:bg-blue-100 p-2 rounded-lg transition-colors" title="Edit">
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button onClick={() => handleDelete(program.id, program.program)} className="text-red-500 hover:text-red-600 bg-red-50/50 hover:bg-red-100 p-2 rounded-lg transition-colors" title="Hapus">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        <div className="bg-white/50 backdrop-blur border-t border-gray-100 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <p className="text-sm text-gray-600 font-medium text-center sm:text-left">
              Menampilkan <span className="font-bold text-gray-900">{paginatedPrograms.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1}</span> hingga <span className="font-bold text-gray-900">{Math.min(currentPage * itemsPerPage, filteredPrograms.length)}</span> dari <span className="font-bold text-gray-900">{filteredPrograms.length}</span> program
            </p>
          </div>
          <div className="flex-1 flex items-center justify-between sm:justify-end">
            <nav className="relative z-0 inline-flex flex-wrap justify-center rounded-xl shadow-sm -space-x-px overflow-hidden bg-white border border-gray-200/50" aria-label="Pagination">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="relative inline-flex items-center px-3 py-2 text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Sebelumnya
              </button>
              {[...Array(Math.max(totalPages, 1))].map((_, i) => (
                <button
                  key={i + 1}
                  onClick={() => setCurrentPage(i + 1)}
                  className={`relative inline-flex items-center px-4 py-2 border-x border-gray-200/50 text-sm font-medium transition-colors ${currentPage === i + 1 ? 'z-10 bg-gradient-to-br from-red-50 to-orange-50 text-red-600' : 'bg-white text-gray-500 hover:bg-gray-50'}`}
                >
                  {i + 1}
                </button>
              ))}
              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.max(totalPages, 1)))}
                disabled={currentPage === Math.max(totalPages, 1)}
                className="relative inline-flex items-center px-3 py-2 text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Berikutnya
              </button>
            </nav>
          </div>
        </div>
      </div>
    </div>
  );
}
