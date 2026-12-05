import {uzLatin} from './locale.mjs';
import {topics} from './practice-state.mjs';
const words={
  "en": "tea|sugar|bill|bus|ticket|stop|room|key|breakfast|rain|wind|sun|head|doctor|appointment|book|assignment|library|meeting|report|suggestion|apartment|rent|internet|shirt|size|receipt|today|tomorrow|address",
  "uz": "чой|шакар|ҳисоб|автобус|чипта|бекат|хона|калит|нонушта|ёмғир|шамол|қуёш|бош|шифокор|қабул вақти|китоб|топшириқ|кутубхона|учрашув|ҳисобот|таклиф|хонадон|ижара ҳақи|интернет|кўйлак|ўлчам|чек|бугун|эртага|манзил",
  "ru": "чай|сахар|счёт|автобус|билет|остановка|комната|ключ|завтрак|дождь|ветер|солнце|голова|врач|запись на приём|книга|задание|библиотека|встреча|отчёт|предложение|квартира|арендная плата|интернет|рубашка|размер|чек|сегодня|завтра|адрес",
  "ar": "شاي|سكّر|فاتورة|حافلة|تذكرة|موقف|غرفة|مفتاح|فطور|مطر|رياح|شمس|رأس|طبيب|موعد|كتاب|واجب|مكتبة|اجتماع|تقرير|اقتراح|شقة|إيجار|إنترنت|قميص|مقاس|إيصال|اليوم|غداً|عنوان",
  "tr": "çay|şeker|hesap|otobüs|bilet|durak|oda|anahtar|kahvaltı|yağmur|rüzgâr|güneş|baş|doktor|randevu|kitap|ödev|kütüphane|toplantı|rapor|öneri|daire|kira|internet|gömlek|beden|fiş|bugün|yarın|adres",
  "es": "té|azúcar|cuenta|autobús|billete|parada|habitación|llave|desayuno|lluvia|viento|sol|cabeza|médico|cita|libro|tarea|biblioteca|reunión|informe|sugerencia|apartamento|alquiler|internet|camisa|talla|recibo|hoy|mañana|dirección",
  "fr": "thé|sucre|addition|bus|ticket|arrêt|chambre|clé|petit déjeuner|pluie|vent|soleil|tête|médecin|rendez-vous|livre|devoir|bibliothèque|réunion|rapport|suggestion|appartement|loyer|internet|chemise|taille|reçu|aujourd’hui|demain|adresse",
  "de": "Tee|Zucker|Rechnung|Bus|Fahrkarte|Haltestelle|Zimmer|Schlüssel|Frühstück|Regen|Wind|Sonne|Kopf|Arzt|Termin|Buch|Aufgabe|Bibliothek|Besprechung|Bericht|Vorschlag|Wohnung|Miete|Internet|Hemd|Größe|Kassenbon|heute|morgen|Adresse",
  "zh": "茶|糖|账单|公交车|车票|车站|房间|钥匙|早餐|雨|风|太阳|头|医生|预约|书|作业|图书馆|会议|报告|建议|公寓|房租|互联网|衬衫|尺码|收据|今天|明天|地址",
  "ja": "お茶|砂糖|お会計|バス|切符|停留所|部屋|鍵|朝食|雨|風|太陽|頭|医師|予約|本|課題|図書館|会議|報告書|提案|アパート|家賃|インターネット|シャツ|サイズ|レシート|今日|明日|住所",
  "ko": "차|설탕|계산서|버스|표|정류장|방|열쇠|아침 식사|비|바람|해|머리|의사|예약|책|과제|도서관|회의|보고서|제안|아파트|월세|인터넷|셔츠|사이즈|영수증|오늘|내일|주소",
  "it": "tè|zucchero|conto|autobus|biglietto|fermata|camera|chiave|colazione|pioggia|vento|sole|testa|medico|appuntamento|libro|compito|biblioteca|riunione|rapporto|proposta|appartamento|affitto|internet|camicia|taglia|scontrino|oggi|domani|indirizzo",
  "pt": "chá|açúcar|conta|autocarro|bilhete|paragem|quarto|chave|pequeno-almoço|chuva|vento|sol|cabeça|médico|consulta|livro|tarefa|biblioteca|reunião|relatório|sugestão|apartamento|renda|internet|camisa|tamanho|recibo|hoje|amanhã|morada",
  "hi": "चाय|चीनी|बिल|बस|टिकट|बस स्टॉप|कमरा|चाबी|नाश्ता|बारिश|हवा|सूरज|सिर|डॉक्टर|मुलाक़ात का समय|किताब|काम|पुस्तकालय|बैठक|रिपोर्ट|सुझाव|फ़्लैट|किराया|इंटरनेट|कमीज़|नाप|रसीद|आज|कल|पता"
};
words['uz-Latn']=uzLatin(words.uz);
export function wordCards(language,explanation){
  const meanings=words[explanation].split('|');
  return words[language].split('|').map((text,i)=>{
    const topic=topics[Math.floor(i/3)],index=i%3,lesson=language+'-vocab-'+topic;
    return {id:lesson+':'+index,lesson,topic,index,text,meaning:meanings[i]};
  });
}
