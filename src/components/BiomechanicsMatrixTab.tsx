import React, { useMemo, useState } from 'react';
import { AlertCircle, Search, X } from 'lucide-react';
import type { AthleteAnalytics, MuscleCategory } from '../types/kumite';
import { MUSCLE_DATABASE } from '../data/muscles';

interface BiomechanicsMatrixTabProps {
  athleteName: string;
  analytics: AthleteAnalytics;
}

const CATEGORIES: ('Semua' | MuscleCategory)[] = [
  'Semua',
  'Footwork & Retreat',
  'Pukulan/Tsuki',
  'Tendangan/Geri',
  'Core & Stres'
];

export const BiomechanicsMatrixTab: React.FC<BiomechanicsMatrixTabProps> = ({
  athleteName,
  analytics
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | MuscleCategory>('Semua');
  const [onlyFlagged, setOnlyFlagged] = useState(false);

  const flaggedIds = useMemo(
    () => new Set(analytics.diagnoses.map((d) => d.muscle.id)),
    [analytics.diagnoses]
  );

  const filteredMuscles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MUSCLE_DATABASE.filter((m) => {
      if (selectedCategory !== 'Semua' && m.category !== selectedCategory) return false;
      if (onlyFlagged && !flaggedIds.has(m.id)) return false;
      if (!q) return true;
      const haystack = [
        m.name,
        m.anatomy,
        m.category,
        m.mechanism,
        m.gameplayImpact,
        ...m.weaknessSigns,
        ...m.exercises.map((e) => `${e.name} ${e.focus}`)
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [searchQuery, selectedCategory, onlyFlagged, flaggedIds]);

  return (
    <div className="space-y-5">
      {/* Header + Search + Category Filters */}
      <div className="rounded-[15px] border border-[#ffffff] bg-[#000000] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-lg font-bold uppercase tracking-[0.16em] text-[#ffffff]">
              <span className="text-[#ee1f66]">MATRIKS</span> BIOMEKANIKA (10 KELOMPOK OTOT KUNCI)
            </h1>
            <p className="mt-1 text-xs text-[#ffffff]/65">
              Hubungan langsung antara anatomi otot, mekanika gerak di tatami, tanda kelemahan, dan preskripsi S&amp;C spesifik.
            </p>
          </div>

          {/* Search Input */}
          <div className="relative w-full lg:w-80">
            <label htmlFor="muscle-search-input" className="sr-only">
              Cari otot, teknik, atau latihan S&amp;C
            </label>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#ffffff]/55" />
            <input
              id="muscle-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari otot, teknik (cth. Abductor)..."
              className="min-h-[40px] w-full rounded-[10px] border border-[#ffffff] bg-[#000000] py-2 pl-9 pr-9 text-xs text-[#ffffff] placeholder:text-[#ffffff]/45 focus:border-[#ee1f66] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#ffffff]/60 hover:text-[#ee1f66]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Filter Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#333333] pt-4">
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filter kategori otot"
          >
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[36px] rounded-[10px] border px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.06em] transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[#ee1f66] bg-[#ee1f66] text-[#ffffff]'
                      : 'border-[#ffffff]/50 bg-[#000000] text-[#ffffff] hover:border-[#ffffff] hover:bg-[#29292a]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setOnlyFlagged((v) => !v)}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-[10px] border px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] transition-colors whitespace-nowrap ${
              onlyFlagged
                ? 'border-[#ee1f66] bg-[#ee1f66] text-[#ffffff]'
                : 'border-[#ee1f66] bg-[#000000] text-[#ee1f66] hover:bg-[#29292a]'
            }`}
          >
            <AlertCircle className="h-3.5 w-3.5" />
            <span>
              PRIORITAS {athleteName} ({flaggedIds.size})
            </span>
          </button>
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs text-[#ffffff]/65">
        <span>
          Menampilkan{' '}
          <strong className="font-mono-tabular text-[#ffffff]">{filteredMuscles.length}</strong>{' '}
          dari {MUSCLE_DATABASE.length} kelompok otot
        </span>
      </div>

      {/* Muscle Education Cards */}
      {filteredMuscles.length === 0 ? (
        <div className="rounded-[15px] border border-[#ffffff] bg-[#000000] p-10 text-center">
          <p className="text-xs font-semibold text-[#ffffff]/75">
            Tidak ada kelompok otot yang cocok dengan pencarian atau filter saat ini.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('Semua');
              setOnlyFlagged(false);
            }}
            className="mt-4 rounded-[10px] bg-[#ee1f66] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[#ffffff] hover:bg-[#ee1f66]/85"
          >
            RESET SEMUA FILTER
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {filteredMuscles.map((muscle, idx) => {
            const isFlagged = flaggedIds.has(muscle.id);
            return (
              <article
                key={muscle.id}
                className={`flex flex-col justify-between rounded-[15px] border p-5 ${
                  isFlagged
                    ? 'border-[#ee1f66] bg-[#29292a]'
                    : 'border-[#ffffff]/70 bg-[#000000]'
                }`}
              >
                <div className="space-y-3.5">
                  {/* Title & Category */}
                  <div className="border-b border-[#333333] pb-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h2 className="text-sm font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                        <span className="text-[#ee1f66]">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>{' '}
                        {muscle.name}
                      </h2>
                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="rounded-[8px] border border-[#ffffff]/50 bg-[#000000] px-2 py-0.5 font-bold text-[#ffffff]">
                          {muscle.category}
                        </span>
                        {isFlagged && (
                          <span className="rounded-[8px] bg-[#ee1f66] px-2 py-0.5 font-bold uppercase text-[#ffffff]">
                            PRIORITAS
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="mt-1 text-[11px] text-[#ffffff]/60">Anatomi: {muscle.anatomy}</p>
                  </div>

                  <div>
                    <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                      MEKANISME GERAK BIOMEKANIKA
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#ffffff]/80">
                      {muscle.mechanism}
                    </p>
                  </div>

                  <div>
                    <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                      DAMPAK KE TEKNIK &amp; GAMEPLAY KUMITE
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#ffffff]/80">
                      {muscle.gameplayImpact}
                    </p>
                  </div>

                  <div>
                    <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#ee1f66]">
                      TANDA KELEMAHAN DI TATAMI
                    </h3>
                    <ul className="mt-1 list-disc space-y-1 pl-4 text-xs leading-relaxed text-[#ffffff]/80">
                      {muscle.weaknessSigns.map((sign, sIdx) => (
                        <li key={sIdx}>{sign}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* S&C Exercises */}
                <div className="mt-4 border-t border-[#333333] pt-3.5">
                  <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#ee1f66]">
                    REKOMENDASI LATIHAN S&amp;C SPESIFIK
                  </h3>
                  <div className="mt-2.5 space-y-2">
                    {muscle.exercises.map((ex, eIdx) => (
                      <div
                        key={eIdx}
                        className="rounded-[10px] border border-[#333333] bg-[#000000] px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="font-bold text-[#ffffff]">{ex.name}</span>
                          <span className="font-mono-tabular text-[11px] font-bold text-[#ee1f66]">
                            {ex.dosage}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-[#ffffff]/65">{ex.focus}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
