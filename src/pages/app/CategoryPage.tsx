import { useState, useEffect } from 'react';
import { supabase, checkSupabaseConfig } from '../../lib/supabase';
import { Plus, Trash2, Edit, Tag } from 'lucide-react';
import Swal from 'sweetalert2';

export interface ProgramCategory {
  id: string;
  name: string;
  description: string;
}

export default function CategoryPage() {
  const [categories, setCategories] = useState<ProgramCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const isConfigured = checkSupabaseConfig();

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    if (!isConfigured) {
      setLoading(false);
      return;
    }
    
    setLoading(true);
    const { data, error } = await supabase
      .from('program_categories')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      if (error.message.includes('relation "public.program_categories" does not exist') || error.message.includes('schema cache')) {
        Swal.fire({
          title: 'Update Database Diperlukan',
          html: `Tabel <b>program_categories</b> belum tersedia.<br><br>Mohon jalankan script SQL berikut di <a href="https://supabase.com/dashboard" target="_blank" class="text-blue-500 hover:underline">SQL Editor Supabase Anda</a>:<br><br><pre class="text-left text-xs bg-gray-100 p-3 rounded mt-2 overflow-x-auto text-gray-800">CREATE TABLE IF NOT EXISTS program_categories (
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
      } else {
        Swal.fire('Error', 'Gagal mengambil data kategori: ' + error.message, 'error');
      }
    } else {
      setCategories(data || []);
    }
    setLoading(false);
  };

  const showCategoryModal = async (category?: ProgramCategory) => {
    const isEdit = !!category;
    
    const { value: formValues } = await Swal.fire({
      title: isEdit ? 'Edit Kategori' : 'Tambah Kategori',
      html: `
        <div class="space-y-4 text-left">
          <div>
            <label class="block text-sm font-medium text-gray-700">Nama Kategori</label>
            <input id="swal-input-name" class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm" placeholder="Contoh: Standar Isi" value="${category?.name || ''}">
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700">Keterangan</label>
            <textarea id="swal-input-desc" rows="3" class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm" placeholder="Deskripsi kategori...">${category?.description || ''}</textarea>
          </div>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'Simpan',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#dc2626',
      preConfirm: () => {
        const name = (document.getElementById('swal-input-name') as HTMLInputElement).value;
        const description = (document.getElementById('swal-input-desc') as HTMLTextAreaElement).value;
        
        if (!name) {
          Swal.showValidationMessage('Nama Kategori wajib diisi');
          return false;
        }
        
        return { name, description };
      }
    });

    if (formValues) {
      if (!isConfigured) {
        Swal.fire('Error', 'Supabase belum dikonfigurasi', 'error');
        return;
      }

      setLoading(true);
      if (isEdit && category) {
        const { error } = await supabase
          .from('program_categories')
          .update(formValues)
          .eq('id', category.id);
          
        if (error) {
          Swal.fire('Error', 'Gagal memperbarui kategori: ' + error.message, 'error');
        } else {
          Swal.fire({ title: 'Berhasil', text: 'Kategori berhasil diperbarui', icon: 'success', timer: 1500 });
          fetchCategories();
        }
      } else {
        const { error } = await supabase
          .from('program_categories')
          .insert([formValues]);
          
        if (error) {
          Swal.fire('Error', 'Gagal menambah kategori: ' + error.message, 'error');
        } else {
          Swal.fire({ title: 'Berhasil', text: 'Kategori berhasil ditambahkan', icon: 'success', timer: 1500 });
          fetchCategories();
        }
      }
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!isConfigured) {
      Swal.fire('Error', 'Supabase belum dikonfigurasi', 'error');
      return;
    }

    const result = await Swal.fire({
      title: 'Hapus Kategori?',
      text: "Data yang dihapus tidak dapat dikembalikan!",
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
        .from('program_categories')
        .delete()
        .eq('id', id);
        
      if (error) {
        Swal.fire('Error', 'Gagal menghapus kategori: ' + error.message, 'error');
      } else {
        Swal.fire('Terhapus!', 'Kategori telah dihapus.', 'success');
        fetchCategories();
      }
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full animate-in fade-in zoom-in-95 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight text-gray-900">Kategori Program</h1>
          <p className="mt-2 text-gray-500">Kelola master data kategori/komponen program.</p>
        </div>
        <div className="flex w-full sm:w-auto gap-3">
          <button
            onClick={() => showCategoryModal()}
            type="button"
            className="inline-flex flex-1 sm:flex-none items-center justify-center rounded-xl border border-transparent bg-gradient-to-r from-red-600 to-orange-500 px-5 py-2.5 text-sm font-medium text-white shadow-lg shadow-red-500/30 hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            <Plus className="-ml-1 mr-2 h-5 w-5" />
            Tambah Kategori
          </button>
        </div>
      </div>

      <div className="flex-1 -mx-4 sm:-mx-6 md:-mx-8 px-4 sm:px-6 md:px-8 overflow-auto">
        <div className="inline-block min-w-full align-middle font-sans">
          <table className="min-w-full divide-y divide-gray-200/50 border-collapse table-auto relative">
            <thead className="bg-white/80 backdrop-blur-md sticky top-0 z-10 shadow-sm border-b border-gray-100">
              <tr>
                <th scope="col" className="px-4 py-4 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider w-16">No</th>
                <th scope="col" className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider min-w-[200px]">Nama Kategori</th>
                <th scope="col" className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider min-w-[300px]">Keterangan</th>
                <th scope="col" className="px-4 py-4 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider w-32">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading && categories.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-gray-500 text-sm">
                    <div className="flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500"></div></div>
                  </td>
                </tr>
              ) : categories.length === 0 ? (
                 <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-gray-500 text-sm">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <div className="p-3 rounded-full border border-gray-200 bg-gray-50">
                        <Tag className="w-6 h-6 text-gray-400" />
                      </div>
                      <p>Belum ada kategori yang ditambahkan.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                categories.map((category, index) => (
                  <tr key={category.id} className="hover:bg-gray-50/80 transition-colors group">
                    <td className="px-4 py-4 text-center text-sm font-medium text-gray-900 border-x border-gray-100/50">{index + 1}</td>
                    <td className="px-4 py-4 text-sm font-medium text-gray-900 border-x border-gray-100/50">
                      {category.name}
                    </td>
                    <td className="px-4 py-4 text-sm text-gray-500 border-x border-gray-100/50 whitespace-pre-wrap">
                      {category.description || '-'}
                    </td>
                    <td className="px-4 py-4 text-center space-x-2 border-x border-gray-100/50">
                      <button 
                        onClick={() => showCategoryModal(category)}
                        className="inline-flex p-1.5 text-blue-500 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors border border-transparent hover:border-blue-100"
                        title="Edit"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleDelete(category.id)}
                        className="inline-flex p-1.5 text-red-500 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors border border-transparent hover:border-red-100"
                        title="Hapus"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
