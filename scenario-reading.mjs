// Each row supplies the prompt, correct answer and two distractors in topic order.
const readings = {
  "en": [
    "How does the customer want their tea?|Without sugar|With milk|With ice",
    "Where does the passenger get off?|At the next stop|At the last stop|Two stops before the centre",
    "When is the guest checking out?|Tomorrow morning|This evening|On Sunday",
    "Why take an umbrella?|It might rain|It is snowing|The sun is strong",
    "Since when has the speaker felt ill?|Since yesterday|Just now|Since last week",
    "When is the assignment due?|By Friday|By Monday|By Wednesday",
    "When will the report be sent?|Today|Tomorrow|Next week",
    "When does the speaker want to see the apartment?|On Saturday|On Sunday|On Friday",
    "Why ask for another size?|It is too big|It is too small|They dislike the colour",
    "What time is suggested for the meeting?|Three o’clock|Four o’clock|Two o’clock"
  ],
  "ru": [
    "Как клиент хочет пить чай?|Без сахара|С молоком|Со льдом",
    "Где выйдет пассажир?|На следующей остановке|На конечной|За две остановки до центра",
    "Когда гость выписывается?|Завтра утром|Сегодня вечером|В воскресенье",
    "Зачем брать зонт?|Возможен дождь|Идёт снег|Светит яркое солнце",
    "С каких пор человек плохо себя чувствует?|Со вчерашнего дня|Только что|С прошлой недели",
    "К какому дню нужно закончить задание?|К пятнице|К понедельнику|К среде",
    "Когда отправят отчёт?|Сегодня|Завтра|На следующей неделе",
    "Когда хотят посмотреть квартиру?|В субботу|В воскресенье|В пятницу",
    "Зачем нужен другой размер?|Одежда велика|Одежда мала|Не нравится цвет",
    "На какое время предложили встречу?|На три|На четыре|На два"
  ],
  "ar": [
    "كيف يريد الزبون الشاي؟|بلا سكر|بالحليب|بالثلج",
    "أين سينزل الراكب؟|في المحطة التالية|في المحطة الأخيرة|قبل المركز بمحطتين",
    "متى يغادر النزيل الفندق؟|صباح الغد|مساء اليوم|يوم الأحد",
    "لماذا نأخذ المظلة؟|قد تمطر|الثلج يتساقط|الشمس قوية",
    "منذ متى يشعر المتحدث بالتعب؟|منذ أمس|منذ لحظات|منذ الأسبوع الماضي",
    "متى يجب إنهاء الواجب؟|بحلول الجمعة|بحلول الاثنين|بحلول الأربعاء",
    "متى سيُرسل التقرير؟|اليوم|غداً|الأسبوع المقبل",
    "متى يريد المتحدث رؤية الشقة؟|يوم السبت|يوم الأحد|يوم الجمعة",
    "لماذا يطلب مقاساً آخر؟|القطعة كبيرة|القطعة صغيرة|لا يعجبه اللون",
    "في أي ساعة اقترح اللقاء؟|الثالثة|الرابعة|الثانية"
  ],
  "tr": [
    "Müşteri çayını nasıl istiyor?|Şekersiz|Sütlü|Buzlu",
    "Yolcu nerede inecek?|Sonraki durakta|Son durakta|Merkezden iki durak önce",
    "Konuk ne zaman çıkış yapacak?|Yarın sabah|Bu akşam|Pazar günü",
    "Neden şemsiye alınmalı?|Yağmur yağabilir|Kar yağıyor|Güneş çok güçlü",
    "Konuşan kişi ne zamandan beri hasta?|Dünden beri|Az önce başladı|Geçen haftadan beri",
    "Ödev ne zamana kadar bitmeli?|Cumaya kadar|Pazartesiye kadar|Çarşambaya kadar",
    "Rapor ne zaman gönderilecek?|Bugün|Yarın|Gelecek hafta",
    "Daireyi ne zaman görmek istiyor?|Cumartesi|Pazar|Cuma",
    "Neden başka beden istiyor?|Giysi büyük|Giysi küçük|Rengini beğenmiyor",
    "Buluşma için saat kaç önerildi?|Üç|Dört|İki"
  ],
  "es": [
    "¿Cómo quiere el té el cliente?|Sin azúcar|Con leche|Con hielo",
    "¿Dónde baja el pasajero?|En la próxima parada|En la última parada|Dos paradas antes del centro",
    "¿Cuándo deja el hotel el huésped?|Mañana por la mañana|Esta noche|El domingo",
    "¿Por qué llevar un paraguas?|Puede llover|Está nevando|Hace mucho sol",
    "¿Desde cuándo se siente mal?|Desde ayer|Desde hace un momento|Desde la semana pasada",
    "¿Para cuándo debe terminar la tarea?|Para el viernes|Para el lunes|Para el miércoles",
    "¿Cuándo enviará el informe?|Hoy|Mañana|La semana que viene",
    "¿Cuándo quiere ver el piso?|El sábado|El domingo|El viernes",
    "¿Por qué pide otra talla?|Le queda grande|Le queda pequeña|No le gusta el color",
    "¿A qué hora propone quedar?|A las tres|A las cuatro|A las dos"
  ],
  "fr": [
    "Comment le client veut-il son thé ?|Sans sucre|Avec du lait|Avec des glaçons",
    "Où descend le passager ?|Au prochain arrêt|Au terminus|Deux arrêts avant le centre",
    "Quand le client quitte-t-il l’hôtel ?|Demain matin|Ce soir|Dimanche",
    "Pourquoi prendre un parapluie ?|Il risque de pleuvoir|Il neige|Le soleil tape fort",
    "Depuis quand la personne se sent-elle mal ?|Depuis hier|Depuis un instant|Depuis la semaine dernière",
    "Pour quand faut-il terminer le devoir ?|Pour vendredi|Pour lundi|Pour mercredi",
    "Quand le rapport sera-t-il envoyé ?|Aujourd’hui|Demain|La semaine prochaine",
    "Quand veut-on visiter l’appartement ?|Samedi|Dimanche|Vendredi",
    "Pourquoi demander une autre taille ?|Le vêtement est trop grand|Le vêtement est trop petit|La couleur déplaît",
    "À quelle heure propose-t-on de se voir ?|À trois heures|À quatre heures|À deux heures"
  ],
  "de": [
    "Wie möchte der Gast den Tee?|Ohne Zucker|Mit Milch|Mit Eis",
    "Wo steigt der Fahrgast aus?|An der nächsten Haltestelle|An der Endhaltestelle|Zwei Haltestellen vor dem Zentrum",
    "Wann checkt der Gast aus?|Morgen früh|Heute Abend|Am Sonntag",
    "Warum einen Regenschirm mitnehmen?|Es könnte regnen|Es schneit|Die Sonne scheint stark",
    "Seit wann fühlt sich die Person krank?|Seit gestern|Erst seit eben|Seit letzter Woche",
    "Bis wann muss die Aufgabe fertig sein?|Bis Freitag|Bis Montag|Bis Mittwoch",
    "Wann wird der Bericht verschickt?|Heute|Morgen|Nächste Woche",
    "Wann möchte die Person die Wohnung sehen?|Am Samstag|Am Sonntag|Am Freitag",
    "Warum wird eine andere Größe gewünscht?|Das Kleidungsstück ist zu groß|Das Kleidungsstück ist zu klein|Die Farbe gefällt nicht",
    "Für welche Uhrzeit wird das Treffen vorgeschlagen?|Drei Uhr|Vier Uhr|Zwei Uhr"
  ],
  "zh": [
    "顾客想喝什么样的茶？|不加糖|加牛奶|加冰",
    "乘客在哪里下车？|下一站|终点站|离市中心还有两站的地方",
    "客人什么时候退房？|明天早上|今天晚上|星期日",
    "为什么要带伞？|可能会下雨|正在下雪|阳光很强",
    "说话的人从什么时候开始不舒服？|从昨天开始|刚刚开始|从上周开始",
    "作业要在什么时候完成？|星期五之前|星期一之前|星期三之前",
    "什么时候发送报告？|今天|明天|下周",
    "说话的人想哪天看房？|星期六|星期日|星期五",
    "为什么要换尺码？|衣服太大|衣服太小|不喜欢颜色",
    "建议几点见面？|三点|四点|两点"
  ],
  "ja": [
    "お客さんはどんなお茶を頼みますか。|砂糖なし|ミルク入り|氷入り",
    "乗客はどこで降りますか。|次の停留所|終点|中心部の二つ手前",
    "いつチェックアウトしますか。|明日の朝|今晩|日曜日",
    "なぜ傘を持っていくのですか。|雨が降るかもしれないから|雪が降っているから|日差しが強いから",
    "いつから体調が悪いですか。|昨日から|たった今から|先週から",
    "宿題はいつまでですか。|金曜日まで|月曜日まで|水曜日まで",
    "いつ報告書を送りますか。|今日|明日|来週",
    "いつ部屋を見たいですか。|土曜日|日曜日|金曜日",
    "なぜ別のサイズが必要ですか。|服が大きすぎるから|服が小さすぎるから|色が気に入らないから",
    "何時に会うことを提案していますか。|３時|４時|２時"
  ],
  "ko": [
    "손님은 차를 어떻게 마시고 싶어 하나요?|설탕 없이|우유를 넣어서|얼음을 넣어서",
    "승객은 어디에서 내리나요?|다음 정류장|마지막 정류장|도심 두 정거장 전",
    "손님은 언제 체크아웃하나요?|내일 아침|오늘 저녁|일요일",
    "왜 우산을 챙기나요?|비가 올 수 있어서|눈이 와서|햇빛이 강해서",
    "언제부터 몸이 안 좋았나요?|어제부터|방금부터|지난주부터",
    "과제는 언제까지 끝내야 하나요?|금요일까지|월요일까지|수요일까지",
    "보고서는 언제 보내나요?|오늘|내일|다음 주",
    "언제 집을 보고 싶어 하나요?|토요일|일요일|금요일",
    "왜 다른 사이즈를 원하나요?|옷이 너무 커서|옷이 너무 작아서|색깔이 마음에 들지 않아서",
    "몇 시에 만나자고 하나요?|세 시|네 시|두 시"
  ],
  "it": [
    "Come vuole il tè il cliente?|Senza zucchero|Con latte|Con ghiaccio",
    "Dove scende il passeggero?|Alla prossima fermata|Al capolinea|Due fermate prima del centro",
    "Quando lascia l’albergo l’ospite?|Domani mattina|Stasera|Domenica",
    "Perché prendere l’ombrello?|Potrebbe piovere|Sta nevicando|Il sole è forte",
    "Da quando la persona si sente male?|Da ieri|Da poco|Dalla settimana scorsa",
    "Entro quando bisogna finire il compito?|Entro venerdì|Entro lunedì|Entro mercoledì",
    "Quando verrà inviato il rapporto?|Oggi|Domani|La prossima settimana",
    "Quando vuole vedere l’appartamento?|Sabato|Domenica|Venerdì",
    "Perché chiede un’altra taglia?|Il capo è troppo grande|Il capo è troppo piccolo|Il colore non piace",
    "A che ora propone di incontrarsi?|Alle tre|Alle quattro|Alle due"
  ],
  "pt": [
    "Como quer o chá o cliente?|Sem açúcar|Com leite|Com gelo",
    "Onde sai o passageiro?|Na próxima paragem|Na última paragem|Duas paragens antes do centro",
    "Quando sai o hóspede do hotel?|Amanhã de manhã|Hoje à noite|No domingo",
    "Por que levar um guarda-chuva?|Pode chover|Está a nevar|O sol está forte",
    "Desde quando se sente mal?|Desde ontem|Desde há pouco|Desde a semana passada",
    "Até quando é preciso terminar a tarefa?|Até sexta-feira|Até segunda-feira|Até quarta-feira",
    "Quando será enviado o relatório?|Hoje|Amanhã|Na próxima semana",
    "Quando quer ver o apartamento?|No sábado|No domingo|Na sexta-feira",
    "Por que pede outro tamanho?|A roupa é grande demais|A roupa é pequena demais|Não gosta da cor",
    "A que horas sugere o encontro?|Às três|Às quatro|Às duas"
  ],
  "hi": [
    "ग्राहक चाय कैसी चाहता है?|बिना चीनी|दूध वाली|बर्फ़ के साथ",
    "यात्री कहाँ उतरेगा?|अगले स्टॉप पर|आख़िरी स्टॉप पर|केंद्र से दो स्टॉप पहले",
    "मेहमान होटल कब छोड़ेगा?|कल सुबह|आज शाम|रविवार को",
    "छाता क्यों लेना चाहिए?|बारिश हो सकती है|बर्फ़ पड़ रही है|धूप तेज़ है",
    "बोलने वाले की तबीयत कब से ख़राब है?|कल से|अभी से|पिछले हफ़्ते से",
    "काम कब तक पूरा करना है?|शुक्रवार तक|सोमवार तक|बुधवार तक",
    "रिपोर्ट कब भेजी जाएगी?|आज|कल|अगले हफ़्ते",
    "वह फ़्लैट कब देखना चाहता है?|शनिवार को|रविवार को|शुक्रवार को",
    "दूसरा साइज़ क्यों चाहिए?|कपड़ा बहुत बड़ा है|कपड़ा बहुत छोटा है|रंग पसंद नहीं है",
    "मिलने के लिए कितने बजे का सुझाव है?|तीन बजे|चार बजे|दो बजे"
  ]
};
export function scenarioReading(locale, index) {
  return readings[locale][index].split('|');
}
