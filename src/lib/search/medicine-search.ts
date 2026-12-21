/**
 * Lightweight, SQL-safe spelling-variation expander for common medicine names.
 * SQL Server's default collation (CI_AS) already handles case-insensitive search.
 * Capped at 4 terms to keep parameterized LIKE predicates fast and predictable.
 */
const PHARMA_SYNONYMS: ReadonlyArray<ReadonlyArray<string>> = [
  ["paracetamol", "paracetmol", "paracetemol", "acetaminophen"],
  ["azithromycin", "azithromicin", "azithromycine"],
  ["amoxicillin", "amoxycillin", "amoxcillin"],
  ["ciprofloxacin", "ciprofloxasin", "ciprofloxacine"],
  ["pantoprazole", "pantaprazole", "pantoprazol"],
  ["omeprazole", "omeprazol", "omeprozole"],
  ["metformin", "metformine"],
  ["ibuprofen", "ibuprophen"],
  ["cetirizine", "cetrizine", "cetrizin", "citrizine"],
  ["montelukast", "montelucast"],
  ["amlodipine", "amlodipin"],
  ["atorvastatin", "atorvastatine"],
  ["diclofenac", "diclophenac"],
  ["clopidogrel", "clopidogral"],
  ["levocetirizine", "levocetrizine", "levocetrizin"],
  ["dexamethasone", "dexamethazone"],
  ["metronidazole", "metronidazol"],
  ["cefixime", "cefixim"],
  ["rabeprazole", "rabiprazole"],
  ["losartan", "losartin"],
];

export function expandMedicineSearchTerms(rawQuery: string): string[] {
  const cleaned = rawQuery.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 100);
  if (!cleaned) return [];

  const terms = new Set<string>([cleaned]);

  // Match known pharma spelling groups (partial or exact)
  if (cleaned.length >= 4) {
    for (const group of PHARMA_SYNONYMS) {
      if (group.some((variant) => variant.includes(cleaned) || cleaned.includes(variant))) {
        const canonical = group[0];
        if (canonical) terms.add(canonical);
        for (const variant of group) {
          if (terms.size >= 4) break;
          terms.add(variant);
        }
        break;
      }
    }
  }

  // Common phonetic swaps (ph <-> f, y <-> i) when no synonym group hit
  if (terms.size === 1 && cleaned.length >= 5) {
    if (cleaned.includes("ph")) terms.add(cleaned.replace(/ph/g, "f"));
    else if (cleaned.includes("f")) terms.add(cleaned.replace(/f/g, "ph"));

    if (terms.size < 4 && cleaned.includes("y")) terms.add(cleaned.replace(/y/g, "i"));
  }

  return Array.from(terms).slice(0, 4);
}
