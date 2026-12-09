import type { CellClass, Slide } from "./types";

export const REFERENCE_SLIDES: Slide[] = [
  {
    id: "S01",
    cls: "eos",
    src: "/cells/eosinophil-01.jpg",
    source: "reference",
    difficulty: "clear",
  },
  {
    id: "S02",
    cls: "eos",
    src: "/cells/eosinophil-02.jpg",
    source: "reference",
    difficulty: "crowded",
  },
  {
    id: "S03",
    cls: "lym",
    src: "/cells/lymphocyte-01.jpg",
    source: "reference",
    difficulty: "clear",
  },
  {
    id: "S04",
    cls: "lym",
    src: "/cells/lymphocyte-02.jpg",
    source: "reference",
    difficulty: "clear",
  },
  {
    id: "S05",
    cls: "mon",
    src: "/cells/monocyte-01.jpg",
    source: "reference",
    difficulty: "clear",
  },
  {
    id: "S06",
    cls: "mon",
    src: "/cells/monocyte-02.jpg",
    source: "reference",
    difficulty: "clear",
  },
  {
    id: "S07",
    cls: "neu",
    src: "/cells/neutrophil-01.jpg",
    source: "reference",
    difficulty: "clear",
  },
  {
    id: "S08",
    cls: "neu",
    src: "/cells/neutrophil-02.jpg",
    source: "reference",
    difficulty: "clear",
  },
];

export function slidesByClass(cls: CellClass) {
  return REFERENCE_SLIDES.filter((s) => s.cls === cls);
}
