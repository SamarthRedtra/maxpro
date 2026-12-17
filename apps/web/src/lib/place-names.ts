/** Arabic names of well-known places. Listings hold the English name; the names are those of aqarpro/assistant/places.py. */
const arabic: ReadonlyMap<string, string> = new Map(Object.entries({
  'Doha': 'الدوحة', 'Lusail': 'لوسيل', 'Al Wakrah': 'الوكرة', 'Al Rayyan': 'الريان', 'Al Khor': 'الخور', 'Umm Salal': 'أم صلال',
  'Al Waab': 'الوعب', 'The Pearl': 'اللؤلؤة', 'Porto Arabia': 'بورتو أرابيا', 'Viva Bahriya': 'فيفا بحرية', 'West Bay': 'الخليج الغربي', 'West Bay Lagoon': 'ويست باي لاجون',
  'Al Dafna': 'الدفنة', 'Msheireb': 'مشيرب', 'Bin Mahmoud': 'بن محمود', 'Al Sadd': 'السد', 'Old Airport': 'المطار القديم', 'Al Mansoura': 'المنصورة', 'Najma': 'النجمة',
  'Al Hilal': 'الهلال', 'Al Muntazah': 'المنتزه', 'Al Nasr': 'النصر', 'Madinat Khalifa': 'مدينة خليفة', 'Al Duhail': 'الدحيل', 'Al Markhiya': 'المرخية', 'Onaiza': 'عنيزة',
  'Al Messila': 'المسيلة', 'Al Thumama': 'الثمامة', 'Abu Hamour': 'أبو هامور', 'Ain Khalid': 'عين خالد', 'Al Mirqab': 'المرقاب', 'Umm Ghuwailina': 'أم غويلينة',
  'Al Gharrafa': 'الغرافة', 'Fox Hills': 'فوكس هيلز', 'Lusail Marina': 'مارينا لوسيل', 'Al Erkyah': 'العركية', 'Qetaifan Island': 'جزيرة القطيفان',
}));

/** "The Pearl, Porto Arabia" is translated part by part. A place that is not in the list keeps its name. */
export const placeName = (name: string, ar: boolean): string => ar ? name.split(/\s*[,،]\s*/).map(part => arabic.get(part) ?? part).join('، ') : name;
