import * as chrono from "chrono-node";

// Referencia de parseo para retornar posición y texto
export interface ParseResult {
  date: Date;
  matchedText: string;
  index: number;
  end: number;
}

// Traducciones de días en español → inglés para chrono
const DAY_MAP: Record<string, string> = {
  lunes: "monday",
  martes: "tuesday",
  miércoles: "wednesday",
  miercoles: "wednesday",
  jueves: "thursday",
  viernes: "friday",
  sábado: "saturday",
  sabado: "saturday",
  domingo: "sunday",
};

// Expresiones custom que chrono-node (es) no maneja bien
const customPatterns: {
  regex: RegExp;
  resolve: (match: RegExpMatchArray, ref: Date) => Date | null;
}[] = [
  {
    // "pasado mañana" / "pasado manana"
    regex: /pasado\s+ma[ñn]ana/i,
    resolve: (_, ref) => {
      const d = new Date(ref);
      d.setDate(d.getDate() + 2);
      d.setHours(12, 0, 0, 0);
      return d;
    },
  },
  {
    // "fin de semana"
    regex: /fin\s+de\s+semana/i,
    resolve: (_, ref) => {
      const d = new Date(ref);
      const day = d.getDay(); // 0=dom, 6=sab
      const daysUntilSat = day === 6 ? 7 : (6 - day);
      d.setDate(d.getDate() + daysUntilSat);
      d.setHours(10, 0, 0, 0);
      return d;
    },
  },
  {
    // "próxima semana" / "proxima semana"
    regex: /pr[oó]xima\s+semana/i,
    resolve: (_, ref) => {
      const d = new Date(ref);
      const day = d.getDay();
      const daysUntilMonday = day === 0 ? 1 : (8 - day);
      d.setDate(d.getDate() + daysUntilMonday);
      d.setHours(9, 0, 0, 0);
      return d;
    },
  },
  {
    // "en N días"
    regex: /en\s+(\d+)\s+d[ií]as?/i,
    resolve: (match, ref) => {
      const d = new Date(ref);
      d.setDate(d.getDate() + parseInt(match[1]));
      d.setHours(9, 0, 0, 0);
      return d;
    },
  },
  {
    // "(el) próximo lunes/martes/..."
    regex: /(?:el\s+)?pr[oó]ximo\s+(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)/i,
    resolve: (match, ref) => {
      const targetDay = Object.entries(DAY_MAP).find(([es]) =>
        match[1].toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "") ===
        es.normalize("NFD").replace(/[̀-ͯ]/g, "")
      )?.[1];
      if (!targetDay) return null;
      const days = ["sunday","monday","tuesday","wednesday","thursday","friday","saturday"];
      const targetIdx = days.indexOf(targetDay);
      const d = new Date(ref);
      const cur = d.getDay();
      let diff = targetIdx - cur;
      if (diff <= 0) diff += 7;
      d.setDate(d.getDate() + diff);
      d.setHours(9, 0, 0, 0);
      return d;
    },
  },
  {
    // "(el) lunes/martes/..." sin "próximo" → próximo día de esa semana
    regex: /(?:^|\s)(el\s+)?(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)(?:\s|$)/i,
    resolve: (match, ref) => {
      const normalized = match[2].toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
      const targetDay = Object.entries(DAY_MAP).find(([es]) =>
        es.normalize("NFD").replace(/[̀-ͯ]/g, "") === normalized
      )?.[1];
      if (!targetDay) return null;
      const days = ["sunday","monday","tuesday","wednesday","thursday","friday","saturday"];
      const targetIdx = days.indexOf(targetDay);
      const d = new Date(ref);
      const cur = d.getDay();
      let diff = targetIdx - cur;
      if (diff <= 0) diff += 7;
      d.setDate(d.getDate() + diff);
      d.setHours(9, 0, 0, 0);
      return d;
    },
  },
];

/**
 * Parsea lenguaje natural en español en un texto.
 * Primero intenta patrones custom, luego delega a chrono-node es.
 */
export function parseDateFromText(text: string, refDate?: Date): ParseResult | null {
  const ref = refDate ?? new Date();

  // 1. Intentar patrones custom primero (mayor especificidad)
  for (const { regex, resolve } of customPatterns) {
    const match = text.match(regex);
    if (match && match.index !== undefined) {
      const date = resolve(match, ref);
      if (date) {
        // Detectar si hay hora dentro del mismo texto: "mañana a las 10"
        const afterMatch = text.slice(match.index + match[0].length);
        const timeMatch = afterMatch.match(/a\s+las?\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
        if (timeMatch) {
          let hours = parseInt(timeMatch[1]);
          const minutes = timeMatch[2] ? parseInt(timeMatch[2]) : 0;
          const period = timeMatch[3]?.toLowerCase();
          if (period === "pm" && hours < 12) hours += 12;
          if (period === "am" && hours === 12) hours = 0;
          date.setHours(hours, minutes, 0, 0);
          const fullMatch = match[0] + afterMatch.slice(0, afterMatch.indexOf(timeMatch[0]) + timeMatch[0].length);
          return {
            date,
            matchedText: fullMatch.trim(),
            index: match.index,
            end: match.index + fullMatch.trim().length,
          };
        }
        return {
          date,
          matchedText: match[0].trim(),
          index: match.index,
          end: match.index + match[0].trim().length,
        };
      }
    }
  }

  // 2. Delegar a chrono-node con locale español (maneja "hoy", "mañana", horas, etc.)
  const results = chrono.es.parse(text, ref, { forwardDate: true });
  if (results.length > 0) {
    const r = results[0];
    return {
      date: r.date(),
      matchedText: r.text,
      index: r.index,
      end: r.index + r.text.length,
    };
  }

  return null;
}
