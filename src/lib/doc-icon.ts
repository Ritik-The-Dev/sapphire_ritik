// Simple pictograms so a citizen can recognise a document without reading.
const ICONS: Record<string, string> = {
  id: "🆔",
  aadhaar: "🆔",
  address: "🏠",
  photo: "📷",
  bank: "🏦",
  income: "💰",
  incomeProof: "💰",
  salary: "💰",
  caste: "📜",
  domicile: "🏡",
  residence: "🏡",
  birth: "👶",
  birthRecord: "👶",
  land: "🌾",
  equipment: "🚜",
  quotation: "🧾",
  marksheet: "🎓",
  education: "🎓",
  feeReceipt: "🧾",
  admission: "🧾",
  age: "🎂",
  ration: "🍚",
  family: "👨‍👩‍👧",
  mcp: "🏥",
  aww: "🏥",
  disability: "♿",
  pension: "📄",
  other: "📄",
};

export function docIcon(id: string): string {
  return ICONS[id] ?? "📄";
}
