import type { CellClass } from "./types";

export const CLASS_META: Record<
  CellClass,
  {
    name: string;
    short: string;
    latin: string;
    token: "eos" | "lym" | "mon" | "neu";
    morphology: string;
    stain: string;
  }
> = {
  eos: {
    name: "Eosinophil",
    short: "EOS",
    latin: "Eosinophil",
    token: "eos",
    morphology: "Bilobed nucleus, coarse orange-red granules",
    stain: "Eosinophilic granules take the acid dye",
  },
  lym: {
    name: "Lymphocyte",
    short: "LYM",
    latin: "Lymphocyte",
    token: "lym",
    morphology: "Round dark nucleus, thin sky-blue cytoplasm rim",
    stain: "High nuclear-cytoplasmic ratio, no granules",
  },
  mon: {
    name: "Monocyte",
    short: "MON",
    latin: "Monocyte",
    token: "mon",
    morphology: "Largest WBC, folded kidney nucleus, gray-blue cytoplasm",
    stain: "Ground-glass cytoplasm, lacy chromatin",
  },
  neu: {
    name: "Neutrophil",
    short: "NEU",
    latin: "Neutrophil",
    token: "neu",
    morphology: "3–5 nuclear lobes, pale pink cytoplasm, fine granules",
    stain: "Polymorphonuclear, delicate lilac granulation",
  },
};

export function classLabel(cls: CellClass) {
  return CLASS_META[cls].name;
}

export function classShort(cls: CellClass) {
  return CLASS_META[cls].short;
}
