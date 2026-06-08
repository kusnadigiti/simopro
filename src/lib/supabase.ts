import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const apiSource = import.meta.env.VITE_API_SOURCE;

const isLaravel = apiSource === 'laravel';

// Determine active operation mode (Simulation vs. Real SQL Connection via Laragon)
// We default to "simulation" in the online preview to prevent "Failed to fetch" errors.
export const getSimulatedMode = (): boolean => {
  if (!isLaravel) return false;
  const mode = localStorage.getItem('simopro_use_simulation');
  if (mode === null) {
    // If not set, we default to simulation mode for smooth online preview testing
    return true;
  }
  return mode === 'true';
};

export const setSimulatedMode = (useSim: boolean) => {
  localStorage.setItem('simopro_use_simulation', useSim ? 'true' : 'false');
  // Dispatch a custom event to notify components of mode changes
  window.dispatchEvent(new Event('simopro_mode_changed'));
};

export const getApiBase = () => {
  const customUrl = localStorage.getItem('simopro_laravel_api_url');
  if (customUrl) return customUrl.replace(/\/$/, '');
  return (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api').replace(/\/$/, '');
};

// Helper function to perform fetch with a timeout
async function fetchWithTimeout(url: string, options: RequestInit & { timeout?: number } = {}) {
  const { timeout = 5000, ...fetchOptions } = options;
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, {
      ...fetchOptions,
      signal: controller.signal
    });
    clearTimeout(id);
    return response;
  } catch (error: any) {
    clearTimeout(id);
    if (error.name === 'AbortError') {
      throw new Error(`Koneksi terputus karena batas waktu (Timeout 5 detik). Silakan periksa server backend Laragon Anda di "${getApiBase()}", atau ubah ke "Mode Simulasi" untuk mencoba demo secara offline.`);
    }
    throw error;
  }
}

const defaultCategories = [
  { id: 'cat-1', name: 'Standar Kompetensi Lulusan', description: 'Kategori Standar Kompetensi Lulusan rujukan RKJM' },
  { id: 'cat-2', name: 'Standar Isi', description: 'Pengembangan kurikulum dan administrasi guru Kurikulum Merdeka' },
  { id: 'cat-3', name: 'Standar Proses', description: 'Pelaksanaan KBM, supervisi kelas, dan remedial' },
  { id: 'cat-4', name: 'Standar Penilaian', description: 'Instrumen penilaian hasil belajar dan UKK siswa' }
];

const defaultPrograms = [
  { 
    id: 'p1', 
    no: 1, 
    komponen: 'Standar Kompetensi Lulusan', 
    program: 'Pengembangan Standar Lulusan rujukan', 
    kegiatan: 'Penyusunan target kualifikasi dokumen SKL', 
    indikator: 'Adanya Dokumen target SKL yang tervalidasi Kepala Sekolah', 
    targets_data: { "2026": "1 Dokumen", "2027": "1 Dokumen", "2028": "1 Dokumen", "2029": "1 Dokumen" },
    created_at: new Date().toISOString()
  },
  { 
    id: 'p2', 
    no: 2, 
    komponen: 'Standar Isi', 
    program: 'Pengembangan Manajemen Kurikulum', 
    kegiatan: 'Penyusunan KTSP / Kurikulum Merdeka terbaru', 
    indikator: 'Review dan penetapan Kurikulum Operasional Sekolah (KOS)', 
    targets_data: { "2026": "1 Dokumen", "2027": "2 Dokumen", "2028": "1 Dokumen", "2029": "2 Dokumen" },
    created_at: new Date(Date.now() - 1000 * 3600).toISOString()
  },
  { 
    id: 'p3', 
    no: 3, 
    komponen: 'Standar Proses', 
    program: 'Modernisasi Pembelajaran Digital Berkelanjutan', 
    kegiatan: 'Pelatihan media interaktif Canva dan AI', 
    indikator: 'Sertifikat kompetensi media pengajaran interaktif', 
    targets_data: { "2026": "5 Guru", "2027": "10 Guru", "2028": "15 Guru", "2029": "20 Guru" },
    created_at: new Date(Date.now() - 1000 * 3600 * 2).toISOString()
  }
];

const defaultTargets = [
  { 
    id: 't1', 
    program_id: 'p1', 
    metric: 'Format target sosialisasi SKL guru tahun 2026', 
    progress: 75, 
    expected: 100, 
    created_at: new Date().toISOString() 
  },
  { 
    id: 't2', 
    program_id: 'p2', 
    metric: 'Jumlah jam rujukan pelatihan KTSP staff', 
    progress: 100, 
    expected: 100, 
    created_at: new Date(Date.now() - 1000 * 2400).toISOString() 
  },
  { 
    id: 't3', 
    program_id: 'p3', 
    metric: 'Guru terlatih dalam pembuatan LKPD interaktif', 
    progress: 3, 
    expected: 5, 
    created_at: new Date(Date.now() - 1000 * 4800).toISOString() 
  }
];

const defaultSettings = { 
  id: 'general', 
  data: { years: ["2026", "2027", "2028", "2029"] } 
};

// Seed simulated datastores if not initialized
export const initSimulationDatabase = () => {
  if (!localStorage.getItem('simopro_sim_initialized')) {
    localStorage.setItem('simopro_sim_categories', JSON.stringify(defaultCategories));
    localStorage.setItem('simopro_sim_programs', JSON.stringify(defaultPrograms));
    localStorage.setItem('simopro_sim_targets', JSON.stringify(defaultTargets));
    localStorage.setItem('simopro_sim_settings', JSON.stringify(defaultSettings));
    localStorage.setItem('simopro_sim_initialized', 'true');
  }
};

// Simulated Database Accessors
const getSimData = (key: string): any[] => {
  initSimulationDatabase();
  const val = localStorage.getItem(`simopro_sim_${key}`);
  return val ? JSON.parse(val) : [];
};

const setSimData = (key: string, data: any) => {
  localStorage.setItem(`simopro_sim_${key}`, JSON.stringify(data));
};

// getApiBase has been moved to the top of the file

// Session managers for authentication
const getLocalSession = () => {
  const sess = localStorage.getItem('simopro_laravel_session');
  return sess ? JSON.parse(sess) : null;
};

const setLocalSession = (session: any) => {
  if (session) {
    localStorage.setItem('simopro_laravel_session', JSON.stringify(session));
  } else {
    localStorage.removeItem('simopro_laravel_session');
  }
};

const authListeners: Array<(event: string, session: any) => void> = [];

const laravelAuth = {
  signInWithPassword: async ({ email, password }: any) => {
    // If in simulation mode, authorize instantly!
    if (getSimulatedMode()) {
      const mockSession = {
        token_type: 'Bearer',
        access_token: 'mock-simulated-bearer-token',
        user: { 
          email: email || 'admin@example.com',
          id: 'simulated-admin-uuid-001'
        },
        expires_at: Date.now() + 1000 * 3600 * 24 // 24 hours
      };
      setLocalSession(mockSession);
      authListeners.forEach(listener => listener('SIGNED_IN', mockSession));
      return { data: { session: mockSession }, error: null };
    }

    // Otherwise, attempt real Fetch call to Laragon REST API with timeout
    try {
      const response = await fetchWithTimeout(`${getApiBase()}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
        timeout: 5000
      });
      if (!response.ok) {
        let msg = 'Email atau Password salah';
        try {
          const errRes = await response.json();
          if (errRes && errRes.message) msg = errRes.message;
        } catch (_) {}
        return { data: { session: null }, error: { message: msg } };
      }
      const data = await response.json();
      if (data.success && data.session) {
        setLocalSession(data.session);
        authListeners.forEach(listener => listener('SIGNED_IN', data.session));
        return { data: { session: data.session }, error: null };
      }
      return { data: { session: null }, error: { message: data.message || 'Login gagal' } };
    } catch (err: any) {
      return { 
        data: { session: null }, 
        error: { 
          message: err.message || `Gagal terhubung dengan Laragon/Server di "${getApiBase()}". Untuk mencobanya langsung secara aman tanpa mematikan proteksi browser HTTPS, ubah ke "Mode Simulasi" pada formulir di bawah ini!` 
        } 
      };
    }
  },
  getSession: async () => {
    return { data: { session: getLocalSession() }, error: null };
  },
  onAuthStateChange: (cb: any) => {
    authListeners.push(cb);
    const sess = getLocalSession();
    setTimeout(() => {
      cb('INITIAL_SESSION', sess);
    }, 0);
    return {
      data: {
        subscription: {
          unsubscribe: () => {
            const index = authListeners.indexOf(cb);
            if (index !== -1) authListeners.splice(index, 1);
          }
        }
      }
    };
  },
  signOut: async () => {
    if (!getSimulatedMode()) {
      try {
        const sess = getLocalSession();
        await fetchWithTimeout(`${getApiBase()}/logout`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': sess ? `${sess.token_type} ${sess.access_token}` : ''
          },
          timeout: 3000
        });
      } catch (_) {}
    }
    setLocalSession(null);
    authListeners.forEach(listener => listener('SIGNED_OUT', null));
    return { error: null };
  }
};

class LaravelQueryBuilder {
  private table: string;
  private idFilter: string | null = null;
  private selectFields: string = '*';
  private selectOptions: any = null;
  private singleResult: boolean = false;
  private orderByCol: string | null = null;
  private orderAscending: boolean = true;
  
  private pendingAction: 'select' | 'insert' | 'update' | 'delete' | 'upsert' = 'select';
  private actionPayload: any = null;

  constructor(table: string) {
    this.table = table;
  }

  select(fields: string = '*', options?: { count?: string; head?: boolean }) {
    this.selectFields = fields;
    this.selectOptions = options || null;
    this.pendingAction = 'select';
    return this;
  }

  eq(column: string, value: any) {
    if (column === 'id') {
      this.idFilter = String(value);
    }
    return this;
  }

  order(column: string, { ascending = true } = {}) {
    this.orderByCol = column;
    this.orderAscending = ascending;
    return this;
  }

  single() {
    this.singleResult = true;
    return this;
  }

  insert(records: any[]) {
    this.pendingAction = 'insert';
    this.actionPayload = records;
    return this;
  }

  update(fields: any) {
    this.pendingAction = 'update';
    this.actionPayload = fields;
    return this;
  }

  delete() {
    this.pendingAction = 'delete';
    return this;
  }

  upsert(record: any) {
    this.pendingAction = 'upsert';
    this.actionPayload = record;
    return this;
  }

  then(onfulfilled?: (value: any) => any, onrejected?: (reason: any) => any) {
    return this.execute().then(onfulfilled, onrejected);
  }

  async execute() {
    // Determine mapping path for both API endpoints and simulated database partitions
    let path = '';
    if (this.table === 'program_categories') path = 'categories';
    else if (this.table === 'programs') path = 'programs';
    else if (this.table === 'targets') path = 'targets';
    else if (this.table === 'app_settings') path = 'settings';
    else path = this.table;

    // ----------------------------------------------------
    // FLOW A: CHOOSE CLIENT-SIDE DATABASE EMULATION
    // ----------------------------------------------------
    if (getSimulatedMode()) {
      let isSimSettings = this.table === 'app_settings' || path === 'settings';
      
      if (this.pendingAction === 'select') {
        if (isSimSettings) {
          const setting = getSimData('settings') as any;
          return { data: setting, error: null };
        }

        let items = getSimData(path);

        // Nested Relationship Join Mocking (Standard Targets -> Programs association)
        if (path === 'targets') {
          const programs = getSimData('programs');
          items = items.map(t => {
            const associatedProgram = programs.find((p: any) => p.id === t.program_id) || null;
            return {
              ...t,
              programs: associatedProgram
            };
          });
        }

        // Apply filters
        if (this.idFilter) {
          items = items.filter((x: any) => String(x.id) === String(this.idFilter));
        }

        // Apply sorting
        if (this.orderByCol) {
          const col = this.orderByCol;
          const asc = this.orderAscending;
          items.sort((a: any, b: any) => {
            const valA = a[col];
            const valB = b[col];
            if (valA === undefined) return 1;
            if (valB === undefined) return -1;
            if (valA < valB) return asc ? -1 : 1;
            if (valA > valB) return asc ? 1 : -1;
            return 0;
          });
        }

        let finalData: any = items;
        if (this.singleResult) {
          finalData = items[0] || null;
        }

        return { 
          data: finalData, 
          count: items.length, 
          error: null 
        };
      }

      if (this.pendingAction === 'insert') {
        const insertPayloads = Array.isArray(this.actionPayload) ? this.actionPayload : [this.actionPayload];
        let items = getSimData(path);

        const newRecords = insertPayloads.map((payload: any) => {
          const newId = payload.id || Math.random().toString(36).substring(2, 11);
          return {
            ...payload,
            id: newId,
            created_at: payload.created_at || new Date().toISOString()
          };
        });

        items = [...items, ...newRecords];
        setSimData(path, items);

        return { 
          data: Array.isArray(this.actionPayload) ? newRecords : newRecords[0], 
          error: null 
        };
      }

      if (this.pendingAction === 'update') {
        if (!this.idFilter) {
          return { data: null, error: { message: 'Operasi ubah (update) membutuhkan filter ID (.eq)' } };
        }

        if (isSimSettings) {
          const currentSettings = getSimData('settings') as any;
          const updatedSettings = { ...currentSettings, ...this.actionPayload };
          setSimData('settings', updatedSettings);
          return { data: updatedSettings, error: null };
        }

        let items = getSimData(path);
        let updatedRecord: any = null;

        items = items.map((x: any) => {
          if (String(x.id) === String(this.idFilter)) {
            updatedRecord = { ...x, ...this.actionPayload };
            return updatedRecord;
          }
          return x;
        });

        setSimData(path, items);

        if (!updatedRecord) {
          return { data: null, error: { message: `Record dengan ID ${this.idFilter} tidak ditemukan.` } };
        }

        return { data: updatedRecord, error: null };
      }

      if (this.pendingAction === 'delete') {
        if (!this.idFilter) {
          return { data: null, error: { message: 'Operasi hapus (delete) membutuhkan filter ID (.eq)' } };
        }

        let items = getSimData(path);
        const originalLength = items.length;
        items = items.filter((x: any) => String(x.id) !== String(this.idFilter));
        
        setSimData(path, items);

        if (items.length === originalLength) {
          return { data: null, error: { message: `Record dengan ID ${this.idFilter} tidak ditemukan.` } };
        }

        return { data: { success: true }, error: null };
      }

      if (this.pendingAction === 'upsert') {
        if (isSimSettings) {
          setSimData('settings', this.actionPayload);
          return { data: this.actionPayload, error: null };
        }

        const upsertPayload = this.actionPayload;
        const recordId = upsertPayload.id;

        if (!recordId) {
          return { data: null, error: { message: 'Operasi simpan (upsert) membutuhkan ID record' } };
        }

        let items = getSimData(path);
        const existingIdx = items.findIndex((x: any) => String(x.id) === String(recordId));

        if (existingIdx !== -1) {
          items[existingIdx] = { ...items[existingIdx], ...upsertPayload };
        } else {
          items.push({
            ...upsertPayload,
            created_at: upsertPayload.created_at || new Date().toISOString()
          });
        }

        setSimData(path, items);
        return { data: upsertPayload, error: null };
      }

      return { data: null, error: { message: 'Simulasi aksi database tidak dikenal.' } };
    }


    // ----------------------------------------------------
    // FLOW B: CHOOSE REAL FETCH TO LARAGON HOST
    // ----------------------------------------------------
    const sess = getLocalSession();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Authorization': sess ? `${sess.token_type} ${sess.access_token}` : ''
    };

    try {
      if (this.pendingAction === 'select') {
        let url = `${getApiBase()}/${path}`;
        if (this.idFilter && (this.table === 'app_settings' || this.table === 'settings')) {
          url = `${getApiBase()}/${path}/${this.idFilter}`;
        }

        const response = await fetchWithTimeout(url, { method: 'GET', headers, timeout: 5000 });
        if (!response.ok) {
          return { data: null, count: 0, error: { message: `Gagal memuat data dari ${this.table} (${response.status})` } };
        }

        let data = await response.json();
        let count: number | null = null;

        if (this.selectOptions && this.selectOptions.count) {
          count = Array.isArray(data) ? data.length : 0;
        }

        if (this.table === 'app_settings') {
          if (this.idFilter) {
            return { data: data, error: null };
          }
        }

        if (this.singleResult && Array.isArray(data)) {
          data = data[0] || null;
        }

        if (Array.isArray(data) && this.orderByCol) {
          const col = this.orderByCol;
          const asc = this.orderAscending;
          data.sort((a: any, b: any) => {
            let valA = a[col];
            let valB = b[col];
            if (valA === undefined) return 1;
            if (valB === undefined) return -1;
            if (valA < valB) return asc ? -1 : 1;
            if (valA > valB) return asc ? 1 : -1;
            return 0;
          });
        }

        return { data, count, error: null };
      }

      if (this.pendingAction === 'insert') {
        const records = this.actionPayload;
        const record = Array.isArray(records) ? records[0] : records;
        
        const response = await fetchWithTimeout(`${getApiBase()}/${path}`, {
          method: 'POST',
          headers,
          body: JSON.stringify(record),
          timeout: 5000
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          return { data: null, error: { message: errData.error || `Gagal menambah data ke ${this.table} (${response.status})` } };
        }

        const data = await response.json();
        return { data: Array.isArray(records) ? [data] : data, error: null };
      }

      if (this.pendingAction === 'update') {
        if (!this.idFilter) {
          return { data: null, error: { message: 'Operasi ubah (update) membutuhkan filter ID (.eq)' } };
        }

        const response = await fetchWithTimeout(`${getApiBase()}/${path}/${this.idFilter}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify(this.actionPayload),
          timeout: 5000
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          return { data: null, error: { message: errData.error || `Gagal mengubah data ${this.table} (${response.status})` } };
        }

        const data = await response.json();
        return { data, error: null };
      }

      if (this.pendingAction === 'delete') {
        if (!this.idFilter) {
          return { data: null, error: { message: 'Operasi hapus (delete) membutuhkan filter ID (.eq)' } };
        }

        const response = await fetchWithTimeout(`${getApiBase()}/${path}/${this.idFilter}`, {
          method: 'DELETE',
          headers,
          timeout: 5000
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          return { data: null, error: { message: errData.error || `Gagal menghapus data ${this.table} (${response.status})` } };
        }

        const data = await response.json();
        return { data, error: null };
      }

      if (this.pendingAction === 'upsert') {
        const record = this.actionPayload;
        const recordId = record.id;
        if (!recordId) {
          return { data: null, error: { message: 'Operasi simpan (upsert) membutuhkan ID record' } };
        }

        const response = await fetchWithTimeout(`${getApiBase()}/${path}/${recordId}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify(record),
          timeout: 5000
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          return { data: null, error: { message: errData.error || `Gagal upsert data ${this.table} (${response.status})` } };
        }

        const data = await response.json();
        return { data, error: null };
      }

      return { data: null, error: { message: 'Aksi query tidak dikenal' } };
    } catch (err: any) {
      return { 
        data: null, 
        error: { 
          message: err.message || `Koneksi gagal (Failed to fetch). Pastikan server backend Laravel Anda berjalan di "${getApiBase()}" (atau periksa pengaturan Laragon Anda)!` 
        } 
      };
    }
  }
}

const laravelChannel = {
  on: function() { return this; },
  subscribe: function() { return this; }
};

const laravelClient = {
  auth: laravelAuth,
  from: (table: string) => new LaravelQueryBuilder(table),
  channel: (name: string) => laravelChannel,
  removeChannel: (channel: any) => {}
};

// Create default Supabase client
const supabaseClient = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder_key'
);

export const supabase = isLaravel ? (laravelClient as any) : supabaseClient;

export const checkSupabaseConfig = () => {
  if (isLaravel) {
    return true; // Local Laravel Acts as config-ready always
  }
  return !!(supabaseUrl && supabaseUrl !== 'YOUR_SUPABASE_URL' && 
            supabaseAnonKey && supabaseAnonKey !== 'YOUR_SUPABASE_ANON_KEY');
};
