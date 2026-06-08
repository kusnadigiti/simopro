import { useState, useEffect } from 'react';
import { Target, Plus, Edit2, Trash2, Search } from 'lucide-react';
import { supabase, checkSupabaseConfig } from '../../lib/supabase';
import Swal from 'sweetalert2';

interface ProgramRKJM {
  id: string;
  kegiatan: string;
  program: string;
}

interface TargetItem {
  id: string;
  program_id: string;
  programs?: ProgramRKJM;
  metric: string;
  progress: number;
  expected: number;
}

export default function TargetPage() {
  const [targets, setTargets] = useState<TargetItem[]>([]);
  const [programs, setPrograms] = useState<ProgramRKJM[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const isConfigured = checkSupabaseConfig();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    if (!isConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    
    // Fetch Programs for the dropdown
    const { data: pData } = await supabase
      .from('programs')
      .select('id, kegiatan, program')
      .order('no', { ascending: true });
      
    if (pData) setPrograms(pData);

    // Fetch Targets
    const { data: tData, error } = await supabase
      .from('targets')
      .select(`
        *,
        programs ( id, kegiatan, program )
      `)
      .order('created_at', { ascending: false });

    if (error) {
      let errMsg = error.message;
      if (errMsg.includes('schema cache')) {
        errMsg = 'Tabel targets belum tersedia. Silakan jalankan script SQL Anda.';
      }
      Swal.fire('Error', 'Gagal mengambil data target: ' + errMsg, 'error');
    } else if (tData) {
      setTargets(tData as unknown as TargetItem[]);
    }
    setLoading(false);
  };

  const showTargetModal = async (target?: TargetItem) => {
    if (programs.length === 0) {
      Swal.fire('Info', 'Harap tambahkan data Program RKJM terlebih dahulu sebelum membuat target.', 'info');
      return;
    }

    const isEdit = !!target;
    
    let programOptions = programs.map(p => 
      `<option value="${p.id}" ${target?.program_id === p.id ? 'selected' : ''}>${p.program} - ${p.kegiatan}</option>`
    ).join('');

    const { value: formValues } = await Swal.fire({
      title: isEdit ? 'Edit Target' : 'Tambah Target',
      html: `
        <div class="text-left space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700">Program / Kegiatan</label>
            <select id="swal-input-program-id" class="mt-1 block w-full border border-gray-300 bg-white rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm">
              ${programOptions}
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700">Metrik / Penjelasan Target</label>
            <input id="swal-input-metric" class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm" placeholder="Contoh: Pengadaan 5 Unit Komputer" value="${target?.metric || ''}">
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700">Progress Saat Ini (%)</label>
              <input type="number" id="swal-input-progress" class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm" placeholder="0" value="${target?.progress || 0}" min="0" max="100">
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Target Akhir (%)</label>
              <input type="number" id="swal-input-expected" class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm" placeholder="100" value="${target?.expected || 100}" min="0">
            </div>
          </div>
        </div>
      `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: 'Simpan',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#dc2626',
      preConfirm: () => {
        const program_id = (document.getElementById('swal-input-program-id') as HTMLSelectElement).value;
        const metric = (document.getElementById('swal-input-metric') as HTMLInputElement).value;
        const progress = parseInt((document.getElementById('swal-input-progress') as HTMLInputElement).value) || 0;
        const expected = parseInt((document.getElementById('swal-input-expected') as HTMLInputElement).value) || 100;
        
        if (!program_id || !metric) {
          Swal.showValidationMessage('Program dan Metrik wajib diisi');
          return false;
        }
        
        return { program_id, metric, progress, expected };
      }
    });

    if (formValues) {
      if (!isConfigured) return;

      setLoading(true);
      if (isEdit && target) {
        const { error } = await supabase
          .from('targets')
          .update(formValues)
          .eq('id', target.id);
          
        if (error) {
          Swal.fire('Error', 'Gagal memperbarui target: ' + error.message, 'error');
        } else {
          Swal.fire({ title: 'Berhasil', text: 'Target berhasil diperbarui', icon: 'success', timer: 1500 });
          fetchData();
        }
      } else {
        const { error } = await supabase
          .from('targets')
          .insert([formValues]);
          
        if (error) {
          Swal.fire('Error', 'Gagal menambah target: ' + error.message, 'error');
        } else {
          Swal.fire({ title: 'Berhasil', text: 'Target berhasil ditambahkan', icon: 'success', timer: 1500 });
          fetchData();
        }
      }
      setLoading(false);
    }
  };

  const showUpdateProgressModal = async (target: TargetItem) => {
    const { value: progress } = await Swal.fire({
      title: 'Update Progress',
      text: target.metric,
      input: 'range',
      inputAttributes: {
        min: '0',
        max: target.expected.toString(),
        step: '1'
      },
      inputValue: target.progress,
      showCancelButton: true,
      confirmButtonText: 'Simpan',
      confirmButtonColor: '#dc2626',
    });

    if (progress !== undefined && progress !== false) {
      setLoading(true);
      const { error } = await supabase
        .from('targets')
        .update({ progress: parseInt(progress) })
        .eq('id', target.id);

      if (error) {
        Swal.fire('Error', 'Gagal update progress: ' + error.message, 'error');
      } else {
        fetchData();
        Swal.fire({ title: 'Update Berhasil', icon: 'success', timer: 1500 });
      }
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, metric: string) => {
    if (!isConfigured) return;

    const result = await Swal.fire({
      title: 'Hapus Target?',
      text: `Anda yakin ingin menghapus "${metric}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Ya, hapus!'
    });

    if (result.isConfirmed) {
      setLoading(true);
      const { error } = await supabase.from('targets').delete().eq('id', id);
      if (error) {
        Swal.fire('Error', 'Gagal menghapus: ' + error.message, 'error');
      } else {
        fetchData();
        Swal.fire('Terhapus!', 'Target dihapus.', 'success');
      }
      setLoading(false);
    }
  };

  const filteredTargets = targets.filter(t => {
    const searchLower = searchTerm.toLowerCase();
    return (
      t.metric.toLowerCase().includes(searchLower) || 
      (t.programs?.kegiatan || '').toLowerCase().includes(searchLower) ||
      (t.programs?.program || '').toLowerCase().includes(searchLower)
    );
  });

  return (
    <div className="h-full flex flex-col animate-in fade-in zoom-in-95 duration-500">
      <div className="sm:flex sm:items-center sm:justify-between mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight text-gray-900">Target & Metrik</h1>
          <p className="mt-2 text-sm text-gray-500">Pantau dan update progress pencapaian dari Kegiatan RKJM.</p>
        </div>
        <div className="mt-4 sm:flex sm:items-center sm:mt-0 gap-4">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
              <Search className="w-5 h-5 text-gray-400" />
            </div>
            <input
              type="text"
              className="bg-white/80 backdrop-blur border border-white shadow-sm text-gray-900 text-sm rounded-xl focus:ring-red-500 focus:border-red-500 block w-full pl-10 p-2.5 outline-none transition-all"
              placeholder="Cari target..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button
            onClick={() => showTargetModal()}
            className="inline-flex items-center justify-center rounded-xl border border-transparent bg-gradient-to-r from-red-600 to-orange-500 px-5 py-2.5 text-sm font-medium text-white shadow-lg shadow-red-500/30 hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            <Plus className="-ml-1 mr-2 h-5 w-5" />
            Tambah Target
          </button>
        </div>
      </div>

      {loading && targets.length === 0 ? (
        <div className="text-center py-12 flex justify-center text-gray-500">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-red-500"></div>
        </div>
      ) : filteredTargets.length === 0 ? (
        <div className="text-center py-12 text-gray-500 bg-white/60 backdrop-blur border border-white rounded-3xl shadow-sm">
          Belum ada target yang ditambahkan.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3 overflow-y-auto pb-4">
          {filteredTargets.map((target) => (
            <div key={target.id} className="bg-white/70 backdrop-blur-md shadow-xl shadow-gray-200/40 border border-white rounded-3xl p-6 relative group transform transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:bg-white/90">
              <div className="absolute top-4 right-4 flex space-x-2 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
                <button onClick={() => showTargetModal(target)} className="text-gray-400 hover:text-blue-500 bg-white shadow-sm border border-gray-100 p-2 rounded-lg transition-colors">
                  <Edit2 className="h-4 w-4" />
                </button>
                <button onClick={() => handleDelete(target.id, target.metric)} className="text-gray-400 hover:text-red-500 bg-white shadow-sm border border-gray-100 p-2 rounded-lg transition-colors">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="flex justify-between items-start mb-6 pr-16 bg-gradient-to-br from-gray-50 to-white p-4 rounded-2xl border border-gray-100">
                <div className="flex-1">
                  <p className="text-xs font-bold text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-orange-500 uppercase tracking-widest line-clamp-1" title={target.programs?.program}>
                    {target.programs?.program || 'Program Dihapus'}
                  </p>
                  <p className="text-xs font-semibold text-gray-500 mt-1 line-clamp-1 truncate" title={target.programs?.kegiatan}>
                    {target.programs?.kegiatan || ''}
                  </p>
                  <h3 className="mt-3 text-lg font-display font-bold text-gray-900 line-clamp-2 leading-tight" title={target.metric}>{target.metric}</h3>
                </div>
              </div>
              
              <div className="mt-4 px-2">
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="text-gray-500 font-medium">Progress</span>
                  <span className="font-display font-bold text-gray-900 bg-gray-100 px-2 py-0.5 rounded-md">{target.progress}% / {target.expected}%</span>
                </div>
                <div className="w-full bg-gray-200/50 rounded-full h-3 overflow-hidden shadow-inner">
                  <div 
                    className={`h-full rounded-full transition-all duration-1000 ease-out bg-gradient-to-r ${
                      (target.progress / target.expected) < 0.5 ? 'from-red-400 to-rose-500' : 
                      (target.progress / target.expected) < 0.99 ? 'from-yellow-400 to-amber-500' : 'from-green-400 to-emerald-500'
                    }`} 
                    style={{ width: `${Math.min(100, Math.max(0, (target.progress / target.expected) * 100))}%` }}
                  ></div>
                </div>
              </div>

              <div className="mt-6">
                <button 
                  onClick={() => showUpdateProgressModal(target)}
                  className="w-full flex justify-center items-center px-4 py-3 border border-gray-200 shadow-sm text-sm font-semibold rounded-xl text-gray-700 bg-white hover:bg-gray-50 hover:text-red-600 focus:outline-none transition-colors group-hover:border-red-200"
                >
                  <Target className="h-4 w-4 mr-2 text-gray-400 group-hover:text-red-500 transition-colors" />
                  Update Cepat Progress
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
