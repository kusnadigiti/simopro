<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use App\Models\AppSetting;
use App\Models\ProgramCategory;
use App\Models\Program;
use App\Models\Target;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // 1. Seed Admin User
        $adminId = Str::uuid()->toString();
        User::create([
            'id' => $adminId,
            'name' => 'Administrator',
            'email' => 'admin@gmail.com',
            'password' => Hash::make('admin12345'),
            'role' => 'admin',
        ]);

        // 2. Seed Default App Settings
        AppSetting::create([
            'id' => 'general',
            'data' => [
                'years' => ['2026', '2027', '2028', '2029']
            ]
        ]);

        // 3. Seed Program Categories
        $cat1 = ProgramCategory::create([
            'name' => 'Standar Kompetensi Lulusan',
            'description' => 'Kategori pengembangan kompetensi kelulusan siswa.'
        ]);

        $cat2 = ProgramCategory::create([
            'name' => 'Standar Isi',
            'description' => 'Kategori kurikulum, KTSP, dan standar isi pendidikan.'
        ]);

        // 4. Seed Programs
        $prog1 = Program::create([
            'no' => 1,
            'komponen' => 'Standar Kompetensi Lulusan',
            'program' => 'Pengembangan SKL',
            'kegiatan' => 'Penyusunan SKL',
            'indikator' => 'Dokumen SKL',
            'targets_data' => [
                '2026' => '1 Dokumen',
                '2027' => '1 Dokumen',
                '2028' => '1 Dokumen',
                '2029' => '1 Dokumen',
            ]
        ]);

        $prog2 = Program::create([
            'no' => 2,
            'komponen' => 'Standar Isi',
            'program' => 'Pengembangan Kurikulum',
            'kegiatan' => 'Penyusunan KTSP',
            'indikator' => 'Dokumen KTSP',
            'targets_data' => [
                '2026' => '1 Dokumen',
                '2027' => '1 Dokumen',
                '2028' => '1 Dokumen',
                '2029' => '1 Dokumen',
            ]
        ]);

        // 5. Seed Targets
        Target::create([
            'program_id' => $prog1->id,
            'metric' => 'Rata-rata nilai kompetensi kelulusan',
            'progress' => 85,
            'expected' => 100,
        ]);

        Target::create([
            'program_id' => $prog2->id,
            'metric' => 'Persentase guru mengimplementasikan KTSP',
            'progress' => 60,
            'expected' => 100,
        ]);
    }
}
