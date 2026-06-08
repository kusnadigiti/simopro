import { AlertTriangle } from 'lucide-react';

export default function MissingSupabaseConfig() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-md p-6 text-center border-t-4 border-red-600">
        <AlertTriangle className="mx-auto h-12 w-12 text-yellow-500 mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Supabase Belum Dikonfigurasi</h2>
        <p className="text-gray-600 mb-6">
          Aplikasi ini membutuhkan Supabase sebagai backend dan database. Peringatan ini muncul karena kredensial Supabase belum diatur.
        </p>
        <div className="bg-gray-100 p-4 rounded-md text-left text-sm font-mono overflow-x-auto mb-4 border border-gray-200">
          <p>Tambahkan variabel berikut pada menu <strong>Settings &gt; Secrets</strong> atau file .env:</p>
          <ul className="list-disc pl-5 mt-2 space-y-1">
            <li>VITE_SUPABASE_URL</li>
            <li>VITE_SUPABASE_ANON_KEY</li>
          </ul>
        </div>
        <p className="text-sm text-gray-500">
          Silakan buka App Preview di tab baru ('Open in new tab') setelah mengatur variabel untuk memuat ulang aplikasi.
        </p>
      </div>
    </div>
  );
}
