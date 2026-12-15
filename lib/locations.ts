import data from "./afghanistan-locations.json";

export interface District { name_en: string; name_ps: string }
export interface Province {
  name_en: string; name_ps: string; capital_en: string; capital_ps: string;
  region?: string; district_count?: number; districts: District[];
  major_cities_areas?: string[];
}
export const provinces = (data as { provinces: Province[] }).provinces;
export function provinceByEn(name: string) { return provinces.find((p) => p.name_en === name); }
export function districtsOf(provinceEn: string): District[] { return provinceByEn(provinceEn)?.districts ?? []; }
