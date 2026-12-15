"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, buttonClass } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { PageHeading } from "@/components/ui/PageHeading";
import { SourceNote } from "@/components/ui/SourceNote";
import { LaporDialog } from "@/features/lapor/LaporDialog";
import { CuacaKantor } from "@/features/siap/Cuaca";
import { PanelHakWarga } from "@/features/siap/KartuHakWarga";
import { StatusBuka } from "@/features/siap/StatusBuka";
import { INDEKS_KOSONG } from "@/lib/api/kantor";
import { ambilKantorSatu } from "@/lib/api/data-publik";
import { memakaiMock } from "@/lib/api/laporan";
import { useDataPublik } from "@/lib/api/use-data-publik";
import { JENIS_LABEL, kantorById } from "@/lib/data/kantor";
import { tautanGoogleMaps } from "@/lib/peta/rute";
import { useCekHydrated } from "@/stores/use-hydrated";
import { DaftarTransit } from "./DaftarTransit";
import { JENIS_SINGKAT, LAYANAN_KANTOR, kotaDari, labelKota, type KantorPeta } from "./data";
import { RingkasIndeks, WaktuProses } from "./KartuKantor";
import { useIndeksKantor } from "./useIndeksKantor";

/**
 * Halaman satu kantor (/peta/[id]). Data kurasi dari lib/data; indeks, status buka, cuaca BMKG, dan Kartu Hak Warga
 * dari GET /v1/kantor/{id}, /v1/cuaca, /v1/hak-warga. Tanpa server: indeks dari mock, bagian lain disembunyikan.
 */
export function DetailKantor({ id }: { id: string }) {
  const ready = useCekHydrated();
  const [lapor, setLapor] = useState<string | null>(null);
  const [versi, setVersi] = useState(0);
  const api = useDataPublik(`kantor:${id}:${versi}`, () => ambilKantorSatu(id));
  const mock = useIndeksKantor(ready && memakaiMock, versi);
  const dasar = kantorById(id)!;

  const indeks = api.status === "siap" ? api.data.indeks : mock.status === "siap" ? (mock.indeks[id] ?? INDEKS_KOSONG) : null;
  const k: KantorPeta = { ...dasar, kota: kotaDari(id), indeks: indeks ?? INDEKS_KOSONG, statusBuka: api.status === "siap" ? api.data.statusBuka : undefined };
  const tautanMaps = tautanGoogleMaps([{ nama: k.nama, kotaLabel: labelKota(k.kota), lokasi: k.lokasi }], "transit");

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_400px] lg:gap-14">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <Chip tone={k.jenis === "pn" ? "court" : "brand"}>{JENIS_SINGKAT[k.jenis]}</Chip>
          <span className="text-[14px] text-muted">{labelKota(k.kota)}</span>
        </div>
        <PageHeading className="mt-3" sub={LAYANAN_KANTOR[k.jenis]}>
          {k.nama}
        </PageHeading>

        <div className="mt-6 space-y-3">
          <StatusBuka status={k.statusBuka} />
          {indeks ? (
            <RingkasIndeks k={k} />
          ) : (
            <p className="text-[14px] text-muted" role="status">
              {api.status === "kosong" && !memakaiMock ? "Indeks laporan warga belum bisa dimuat." : "Memuat indeks warga…"}
            </p>
          )}
          <WaktuProses k={k} />
        </div>

        <dl className="mt-8 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 border-t border-line pt-6 text-[15px]">
          <dt className="text-muted">Jenis</dt>
          <dd>{JENIS_LABEL[k.jenis]}</dd>
          <dt className="text-muted">Tarif resmi</dt>
          <dd>
            <span className="font-medium">{k.tarif}</span>
            <span className="block text-[14px] text-muted">{k.catatanTarif}</span>
          </dd>
          <dt className="text-muted">Jam</dt>
          <dd>{k.jam}</dd>
          <dt className="text-muted">Alamat</dt>
          <dd>{k.alamat}</dd>
          <dt className="text-muted">Daring</dt>
          <dd>{k.layananDaring}</dd>
        </dl>

        <DaftarTransit transit={k.transit} className="mt-6" />

        <div className="mt-6 flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => setLapor(k.id)}>
            Lapor pengalaman
          </Button>
          <Link href={`/peta?kantor=${k.id}`} transitionTypes={["nav-back"]} className={buttonClass("secondary", "sm")}>
            Lihat di peta
          </Link>
          {tautanMaps && (
            <a href={tautanMaps} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "sm")}>
              Rute Maps ↗<span className="sr-only"> ke {k.nama} (tab baru)</span>
            </a>
          )}
          <TombolBagikan nama={k.nama} />
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <Chip tone="simulasi">{k.simulasi ? "Data simulasi" : "Perkiraan, cek ke kantor"}</Chip>
        </div>
        <SourceNote sumber={k.sumber} dicekPada={k.dicekPada} className="mt-2" />
      </div>

      <aside className="space-y-5 lg:sticky lg:top-28 lg:self-start" aria-label="Sebelum berangkat">
        <CuacaKantor kantorId={k.id} />
        <PanelHakWarga jenis={k.jenis} kantorId={k.id} />
      </aside>

      <LaporDialog
        kantorId={lapor}
        onTutup={() => {
          setLapor(null);
          setVersi((v) => v + 1);
        }}
      />
    </div>
  );
}

/** Bagikan tautan halaman kantor (Web Share API, atau salin tautan). Tautan hanya memuat ID kantor. */
function TombolBagikan({ nama }: { nama: string }) {
  const [tersalin, setTersalin] = useState(false);

  async function bagikan() {
    const url = window.location.origin + window.location.pathname;
    if (navigator.share) {
      try {
        await navigator.share({ title: nama, text: `Info ${nama} di Satu Nama`, url });
        return;
      } catch (e) {
        if ((e as DOMException).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setTersalin(true);
      setTimeout(() => setTersalin(false), 2500);
    } catch {
      window.prompt("Salin tautan ini:", url);
    }
  }

  return (
    <>
      <Button variant="secondary" size="sm" onClick={bagikan}>
        Bagikan info kantor
      </Button>
      <span role="status" className="sr-only">
        {tersalin ? "Tautan disalin" : ""}
      </span>
      {tersalin && (
        <span aria-hidden="true" className="self-center text-[13px] text-ok">
          Tautan disalin
        </span>
      )}
    </>
  );
}
