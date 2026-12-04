import {messages,topicName,uzLatin} from './locale.mjs';
import {scenarioReading} from './scenario-reading.mjs';
const topics=[
  [
    "cafe",
    "Кафеда",
    "Мен чой буюртма қилмоқчиман.|Шакарсиз бўлсин, илтимос.|Ҳисобни олиб кела оласизми?|Карта билан тўлаш мумкинми?",
    "Сиз кафеда мижозсиз. Чой буюртма қилинг, шакарсиз бўлишини сўранг ва тўлов усулини аниқланг.",
    "Мижоз чойни қандай ичмоқчи?",
    "Шакарсиз",
    "Сутли",
    "Муз билан"
  ],
  [
    "transport",
    "Жамоат транспорти",
    "Автобус қачон келади?|Бу автобус марказга борадими?|Менга битта чипта керак.|Кейинги бекатда тушаман.",
    "Сиз бекатдасиз. Автобус қачон келишини, марказга боришини ва қаерда тушишингизни айтинг.",
    "Йўловчи қаерда тушади?",
    "Кейинги бекатда",
    "Охирги бекатда",
    "Марказга етмасдан икки бекат олдин"
  ],
  [
    "hotel",
    "Меҳмонхонада",
    "Мен хона банд қилганман.|Нонушта соат нечада бошланади?|Хона калитини беринг, илтимос.|Эртага эрталаб меҳмонхонадан чиқаман.",
    "Меҳмонхонага келдингиз. Брон ҳақида хабар беринг, нонушта вақти ва хона калитини сўранг.",
    "Меҳмон қачон чиқиб кетади?",
    "Эртага эрталаб",
    "Бугун кечқурун",
    "Якшанба куни"
  ],
  [
    "weather",
    "Об-ҳаво",
    "Бугун ҳаво совуқ.|Тушдан кейин ёмғир ёғиши мумкин.|Соябонингизни олинг.|Эртага ҳаво илиқроқ бўлади.",
    "Танишингизга бугунги ҳавони тасвирланг, тушдан кейинги эҳтимол ва эртанги ўзгаришни айтинг.",
    "Нима учун соябон олиш айтилган?",
    "Ёмғир ёғиши мумкин",
    "Қор ёғяпти",
    "Кучли қуёш бор"
  ],
  [
    "health",
    "Поликлиникада",
    "Бошим оғрияпти.|Кечадан бери ўзимни ёмон ҳис қиляпман.|Шифокорга қачон учрашсам бўлади?|Қабулга ёзилмоқчиман.",
    "Қабулхонага мурожаат қилинг. Белгингизни, қачондан бери давом этаётганини ва нима сўраётганингизни ёзинг.",
    "Сўзловчи қачондан бери ўзини ёмон ҳис қиляпти?",
    "Кечадан бери",
    "Ҳозирдан бери",
    "Ўтган ҳафтадан бери"
  ],
  [
    "study",
    "Ўқиш ва топшириқ",
    "Китобни кутубхонадан олдим.|Бу топшириқни жумагача тугатишим керак.|Саволни яна бир марта тушунтиринг.|Жавобимни текшириб бера оласизми?",
    "Ўқитувчига топшириқ муддати ҳақида ёзинг ва тушунмаган саволингизни қайта тушунтиришини сўранг.",
    "Топшириқ қачонгача битиши керак?",
    "Жумагача",
    "Душанбагача",
    "Чоршанбагача"
  ],
  [
    "work",
    "Иш ва учрашув",
    "Учрашув соат ўнда бошланади.|Бугун ҳисоботни юбораман.|Янги таклифингиз борми?|Бу масалани эртага муҳокама қиламиз.",
    "Ҳамкасбингизга учрашув вақти, ҳисобот режаси ва муҳокама кунини ёзинг.",
    "Ҳисобот қачон юборилади?",
    "Бугун",
    "Эртага",
    "Кейинги ҳафта"
  ],
  [
    "home",
    "Уй ва ижара",
    "Икки хонали хонадон қидиряпман.|Ойлик ижара ҳақи қанча?|Интернет нархга кирадими?|Хонадонни шанба куни кўрсам бўладими?",
    "Мулк эгасидан ойлик ижара, интернет ва хонадонни кўриш вақтини сўранг.",
    "Хонадонни қайси кунда кўриш сўралган?",
    "Шанба куни",
    "Якшанба куни",
    "Жума куни"
  ],
  [
    "shopping",
    "Харид ва қайтариш",
    "Бу кўйлак менга катта.|Кичикроқ ўлчами борми?|Чекни сақлаб қўйдим.|Маҳсулотни қайтарсам бўладими?",
    "Сотувчига ўлчам муаммосини тушунтиринг, чек борлигини айтинг ва қайтариш мумкинлигини сўранг.",
    "Нима учун бошқа ўлчам сўралган?",
    "Кўйлак катта",
    "Кўйлак кичик",
    "Кўйлакнинг ранги ёқмаган"
  ],
  [
    "schedule",
    "Учрашувни режалаш",
    "Бугун вақтим йўқ.|Эртага тушдан кейин бўшман.|Соат учда учрашсак бўладими?|Манзилни менга юборинг.",
    "Бугун бандлигингизни айтинг ва эртага учрашиш вақти ҳамда манзилини келишинг.",
    "Учрашув учун қайси соат таклиф қилинган?",
    "Соат уч",
    "Соат тўрт",
    "Соат икки"
  ]
];

const catalogs={
  "en": [
    "I'd like to order tea.|No sugar, please.|Could you bring the bill?|Can I pay by card?",
    "When does the bus arrive?|Does this bus go downtown?|I need one ticket.|I'll get off at the next stop.",
    "I have booked a room.|What time does breakfast start?|The room key, please.|I'm checking out tomorrow morning.",
    "It's cold today.|It might rain this afternoon.|Take your umbrella.|It'll be warmer tomorrow.",
    "I have a headache.|I've felt unwell since yesterday.|When can I see a doctor?|I'd like to make an appointment.",
    "I borrowed the book from the library.|I need to finish this assignment by Friday.|Please explain the question again.|Could you check my answer?",
    "The meeting starts at ten.|I'll send the report today.|Do you have a new suggestion?|We'll discuss this tomorrow.",
    "I'm looking for a two-room apartment.|How much is the monthly rent?|Is internet included?|Could I see the apartment on Saturday?",
    "This shirt is too big for me.|Do you have a smaller size?|I kept the receipt.|Can I return the item?",
    "I'm busy today.|I'm free tomorrow afternoon.|Could we meet at three?|Please send me the address."
  ],
  "ru": [
    "Я хочу заказать чай.|Без сахара, пожалуйста.|Не могли бы вы принести счёт?|Можно оплатить картой?",
    "Когда приедет автобус?|Этот автобус идёт в центр?|Мне нужен один билет.|Я выйду на следующей остановке.",
    "У меня забронирован номер.|Во сколько начинается завтрак?|Дайте ключ от номера, пожалуйста.|Я выезжаю завтра утром.",
    "Сегодня холодно.|После обеда может пойти дождь.|Возьмите зонт.|Завтра будет теплее.",
    "У меня болит голова.|Со вчерашнего дня я плохо себя чувствую.|Когда можно попасть к врачу?|Я хочу записаться на приём.",
    "Я взял книгу в библиотеке.|Мне нужно закончить это задание к пятнице.|Объясните вопрос ещё раз.|Не могли бы вы проверить мой ответ?",
    "Встреча начнётся в десять.|Сегодня я отправлю отчёт.|У вас есть новое предложение?|Мы обсудим этот вопрос завтра.",
    "Я ищу двухкомнатную квартиру.|Сколько стоит аренда в месяц?|Интернет входит в стоимость?|Можно посмотреть квартиру в субботу?",
    "Эта рубашка мне велика.|Есть размер поменьше?|Я сохранил чек.|Можно вернуть товар?",
    "Сегодня у меня нет времени.|Завтра после обеда я свободен.|Можем встретиться в три?|Пришлите мне адрес."
  ],
  "tr": [
    "Çay sipariş etmek istiyorum.|Şekersiz olsun, lütfen.|Hesabı getirebilir misiniz?|Kartla ödeyebilir miyim?",
    "Otobüs ne zaman geliyor?|Bu otobüs merkeze gidiyor mu?|Bir bilet lazım.|Bir sonraki durakta ineceğim.",
    "Bir oda ayırttım.|Kahvaltı saat kaçta başlıyor?|Odanın anahtarını verir misiniz?|Yarın sabah otelden ayrılacağım.",
    "Bugün hava soğuk.|Öğleden sonra yağmur yağabilir.|Şemsiyenizi alın.|Yarın hava daha sıcak olacak.",
    "Başım ağrıyor.|Dünden beri kendimi kötü hissediyorum.|Ne zaman doktora görünebilirim?|Randevu almak istiyorum.",
    "Kitabı kütüphaneden aldım.|Bu ödevi cumaya kadar bitirmem gerekiyor.|Soruyu bir kez daha açıklar mısınız?|Cevabımı kontrol edebilir misiniz?",
    "Toplantı saat onda başlıyor.|Raporu bugün göndereceğim.|Yeni bir öneriniz var mı?|Bu konuyu yarın görüşeceğiz.",
    "İki odalı bir daire arıyorum.|Aylık kira ne kadar?|İnternet fiyata dahil mi?|Daireyi cumartesi görebilir miyim?",
    "Bu gömlek bana büyük.|Daha küçük bedeni var mı?|Fişi sakladım.|Ürünü iade edebilir miyim?",
    "Bugün vaktim yok.|Yarın öğleden sonra müsaitim.|Saat üçte buluşabilir miyiz?|Adresi bana gönderin, lütfen."
  ],
  "es": [
    "Quisiera pedir un té.|Sin azúcar, por favor.|¿Podría traer la cuenta?|¿Puedo pagar con tarjeta?",
    "¿Cuándo llega el autobús?|¿Este autobús va al centro?|Necesito un billete.|Me bajaré en la próxima parada.",
    "Tengo una habitación reservada.|¿A qué hora empieza el desayuno?|La llave de la habitación, por favor.|Dejaré la habitación mañana por la mañana.",
    "Hoy hace frío.|Puede llover por la tarde.|Lleve su paraguas.|Mañana hará más calor.",
    "Me duele la cabeza.|Desde ayer me siento mal.|¿Cuándo puedo ver al médico?|Quisiera pedir cita.",
    "Saqué el libro de la biblioteca.|Tengo que terminar esta tarea para el viernes.|Explique la pregunta otra vez, por favor.|¿Podría revisar mi respuesta?",
    "La reunión empieza a las diez.|Hoy enviaré el informe.|¿Tiene alguna propuesta nueva?|Hablaremos de este asunto mañana.",
    "Busco un piso de dos habitaciones.|¿Cuánto cuesta el alquiler al mes?|¿Está incluido el internet?|¿Puedo ver el piso el sábado?",
    "Esta camisa me queda grande.|¿Tiene una talla más pequeña?|Guardé el recibo.|¿Puedo devolver el producto?",
    "Hoy no tengo tiempo.|Mañana por la tarde estoy libre.|¿Podemos quedar a las tres?|Envíeme la dirección, por favor."
  ],
  "fr": [
    "Je voudrais commander du thé.|Sans sucre, s’il vous plaît.|Pourriez-vous apporter l’addition ?|Puis-je payer par carte ?",
    "Quand le bus arrive-t-il ?|Ce bus va-t-il au centre-ville ?|Il me faut un billet.|Je descendrai au prochain arrêt.",
    "J’ai réservé une chambre.|À quelle heure commence le petit-déjeuner ?|La clé de la chambre, s’il vous plaît.|Je quitterai l’hôtel demain matin.",
    "Il fait froid aujourd’hui.|Il pourrait pleuvoir cet après-midi.|Prenez votre parapluie.|Il fera plus doux demain.",
    "J’ai mal à la tête.|Je ne me sens pas bien depuis hier.|Quand puis-je voir un médecin ?|Je voudrais prendre rendez-vous.",
    "J’ai emprunté le livre à la bibliothèque.|Je dois terminer ce devoir d’ici vendredi.|Expliquez la question encore une fois.|Pourriez-vous vérifier ma réponse ?",
    "La réunion commence à dix heures.|J’enverrai le rapport aujourd’hui.|Avez-vous une nouvelle proposition ?|Nous en discuterons demain.",
    "Je cherche un appartement de deux pièces.|Quel est le loyer mensuel ?|Internet est-il compris ?|Puis-je visiter l’appartement samedi ?",
    "Cette chemise est trop grande pour moi.|Avez-vous une taille plus petite ?|J’ai gardé le reçu.|Puis-je retourner cet article ?",
    "Je n’ai pas le temps aujourd’hui.|Je suis libre demain après-midi.|Pourrions-nous nous voir à trois heures ?|Envoyez-moi l’adresse, s’il vous plaît."
  ],
  "de": [
    "Ich möchte Tee bestellen.|Ohne Zucker, bitte.|Könnten Sie die Rechnung bringen?|Kann ich mit Karte bezahlen?",
    "Wann kommt der Bus?|Fährt dieser Bus ins Zentrum?|Ich brauche eine Fahrkarte.|Ich steige an der nächsten Haltestelle aus.",
    "Ich habe ein Zimmer gebucht.|Wann beginnt das Frühstück?|Den Zimmerschlüssel, bitte.|Ich checke morgen früh aus.",
    "Heute ist es kalt.|Am Nachmittag könnte es regnen.|Nehmen Sie Ihren Regenschirm mit.|Morgen wird es wärmer.",
    "Ich habe Kopfschmerzen.|Seit gestern fühle ich mich nicht gut.|Wann kann ich einen Arzt sehen?|Ich möchte einen Termin vereinbaren.",
    "Ich habe das Buch in der Bibliothek ausgeliehen.|Ich muss diese Aufgabe bis Freitag fertig machen.|Erklären Sie die Frage bitte noch einmal.|Könnten Sie meine Antwort prüfen?",
    "Die Besprechung beginnt um zehn Uhr.|Ich schicke den Bericht heute.|Haben Sie einen neuen Vorschlag?|Wir besprechen das morgen.",
    "Ich suche eine Zweizimmerwohnung.|Wie hoch ist die monatliche Miete?|Ist Internet im Preis inbegriffen?|Kann ich die Wohnung am Samstag ansehen?",
    "Dieses Hemd ist mir zu groß.|Haben Sie eine kleinere Größe?|Ich habe den Kassenbon aufgehoben.|Kann ich den Artikel zurückgeben?",
    "Heute habe ich keine Zeit.|Morgen Nachmittag habe ich Zeit.|Können wir uns um drei treffen?|Schicken Sie mir bitte die Adresse."
  ],
  "ar": [
    "أريد أن أطلب شايًا.|بدون سكر، من فضلك.|هل يمكنك إحضار الحساب؟|هل يمكنني الدفع بالبطاقة؟",
    "متى تصل الحافلة؟|هل تذهب هذه الحافلة إلى وسط المدينة؟|أحتاج إلى تذكرة واحدة.|سأنزل في المحطة القادمة.",
    "لقد حجزت غرفة.|متى يبدأ الإفطار؟|مفتاح الغرفة، من فضلك.|سأغادر الفندق غدًا صباحًا.",
    "الجو بارد اليوم.|قد تمطر بعد الظهر.|خذ مظلتك.|سيكون الجو أدفأ غدًا.",
    "رأسي يؤلمني.|لا أشعر أنني بخير منذ أمس.|متى يمكنني مقابلة الطبيب؟|أريد حجز موعد.",
    "استعرت الكتاب من المكتبة.|يجب أن أنهي هذا الواجب بحلول الجمعة.|اشرح السؤال مرة أخرى، من فضلك.|هل يمكنك مراجعة إجابتي؟",
    "يبدأ الاجتماع الساعة العاشرة.|سأرسل التقرير اليوم.|هل لديك اقتراح جديد؟|سنناقش هذا الأمر غدًا.",
    "أبحث عن شقة من غرفتين.|كم يبلغ الإيجار الشهري؟|هل الإنترنت مشمول في السعر؟|هل يمكنني رؤية الشقة يوم السبت؟",
    "هذا القميص كبير عليّ.|هل يوجد مقاس أصغر؟|احتفظت بالإيصال.|هل يمكنني إرجاع هذا المنتج؟",
    "ليس لدي وقت اليوم.|أنا متفرغ غدًا بعد الظهر.|هل يمكننا أن نلتقي في الساعة الثالثة؟|أرسل إليّ العنوان، من فضلك."
  ],
  "zh": [
    "我想点一杯茶。|请不要加糖。|可以把账单拿来吗？|可以刷卡吗？",
    "公交车什么时候到？|这辆车去市中心吗？|我需要一张票。|我在下一站下车。",
    "我订了一个房间。|早餐几点开始？|请给我房间钥匙。|我明天早上退房。",
    "今天很冷。|下午可能下雨。|请带上您的伞。|明天会暖和一些。",
    "我头疼。|从昨天起，我就不太舒服。|我什么时候能看医生？|我想预约。",
    "这本书是我从图书馆借的。|我得在星期五之前完成这份作业。|请再解释一遍这个问题。|您能帮我检查一下答案吗？",
    "会议十点开始。|我今天会把报告发过去。|您有新的建议吗？|我们明天讨论这个问题。",
    "我在找一套有两个房间的公寓。|每月租金是多少？|租金包括网费吗？|我可以星期六去看房吗？",
    "这件衬衫我穿太大了。|有小一点的尺码吗？|我留着收据。|这件商品可以退吗？",
    "我今天没时间。|我明天下午有空。|我们可以三点见面吗？|请把地址发给我。"
  ],
  "ja": [
    "お茶をお願いします。|砂糖は入れないでください。|お会計をお願いします。|カードで払えますか？",
    "バスはいつ来ますか？|このバスは中心街に行きますか？|切符を一枚お願いします。|次の停留所で降ります。",
    "部屋を予約しました。|朝食は何時からですか？|部屋の鍵をお願いします。|明日の朝、チェックアウトします。",
    "今日は寒いです。|午後に雨が降るかもしれません。|傘を持っていってください。|明日はもっと暖かくなります。",
    "頭が痛いです。|昨日から体調が悪いです。|いつ診察を受けられますか？|診察の予約を取りたいです。",
    "図書館で本を借りました。|金曜日までにこの課題を終える必要があります。|もう一度、質問を説明してください。|答えを確認していただけますか？",
    "会議は十時に始まります。|今日、報告書を送ります。|何か新しい提案はありますか？|この件は明日話し合いましょう。",
    "部屋が二つあるアパートを探しています。|月々の家賃はいくらですか？|インターネット代は含まれていますか？|土曜日に部屋を見られますか？",
    "このシャツは私には大きすぎます。|もう少し小さいサイズはありますか？|レシートは取ってあります。|この商品を返品できますか？",
    "今日は時間がありません。|明日の午後は空いています。|三時に会えますか？|住所を送ってください。"
  ],
  "ko": [
    "차를 주문하고 싶어요.|설탕은 빼 주세요.|계산서 좀 가져다주시겠어요?|카드로 결제할 수 있나요?",
    "버스가 언제 와요?|이 버스는 시내로 가나요?|표 한 장이 필요해요.|다음 정류장에서 내릴 거예요.",
    "객실을 예약했어요.|아침 식사는 몇 시부터예요?|객실 열쇠를 주세요.|내일 아침에 체크아웃할 거예요.",
    "오늘은 날씨가 추워요.|오후에 비가 올 수도 있어요.|우산을 가져가세요.|내일은 더 따뜻할 거예요.",
    "머리가 아파요.|어제부터 몸이 안 좋아요.|언제 진료를 받을 수 있나요?|진료 예약을 하고 싶어요.",
    "도서관에서 책을 빌렸어요.|이 과제를 금요일까지 끝내야 해요.|질문을 한 번 더 설명해 주세요.|제 답을 확인해 주시겠어요?",
    "회의는 열 시에 시작해요.|오늘 보고서를 보낼 거예요.|새로운 제안이 있으세요?|이 문제는 내일 논의할 거예요.",
    "방이 두 개 있는 집을 찾고 있어요.|월세가 얼마예요?|인터넷 요금이 포함되어 있나요?|토요일에 집을 볼 수 있나요?",
    "이 셔츠는 저한테 너무 커요.|더 작은 사이즈가 있나요?|영수증을 보관했어요.|이 상품을 반품할 수 있나요?",
    "오늘은 시간이 없어요.|내일 오후에는 시간이 있어요.|세 시에 만날 수 있나요?|주소를 보내 주세요."
  ],
  "it": [
    "Vorrei ordinare un tè.|Senza zucchero, per favore.|Potrebbe portare il conto?|Posso pagare con la carta?",
    "Quando arriva l’autobus?|Questo autobus va in centro?|Mi serve un biglietto.|Scenderò alla prossima fermata.",
    "Ho prenotato una camera.|A che ora inizia la colazione?|La chiave della camera, per favore.|Lascerò l’hotel domani mattina.",
    "Oggi fa freddo.|Nel pomeriggio potrebbe piovere.|Prenda l’ombrello.|Domani farà più caldo.",
    "Ho mal di testa.|Non mi sento bene da ieri.|Quando posso vedere un medico?|Vorrei fissare un appuntamento.",
    "Ho preso il libro in prestito in biblioteca.|Devo finire questo compito entro venerdì.|Spieghi di nuovo la domanda, per favore.|Potrebbe controllare la mia risposta?",
    "La riunione comincia alle dieci.|Oggi invierò il rapporto.|Ha una nuova proposta?|Ne parleremo domani.",
    "Cerco un appartamento di due stanze.|Quanto costa l’affitto mensile?|Internet è incluso?|Posso vedere l’appartamento sabato?",
    "Questa camicia mi sta grande.|Ha una taglia più piccola?|Ho conservato lo scontrino.|Posso restituire il prodotto?",
    "Oggi non ho tempo.|Domani pomeriggio sono libero.|Possiamo incontrarci alle tre?|Mi mandi l’indirizzo, per favore."
  ],
  "pt": [
    "Queria pedir um chá.|Sem açúcar, por favor.|Pode trazer a conta?|Posso pagar com cartão?",
    "Quando chega o autocarro?|Este autocarro vai para o centro?|Preciso de um bilhete.|Vou sair na próxima paragem.",
    "Reservei um quarto.|A que horas começa o pequeno-almoço?|A chave do quarto, por favor.|Vou sair do hotel amanhã de manhã.",
    "Hoje está frio.|Pode chover à tarde.|Leve o guarda-chuva.|Amanhã estará mais quente.",
    "Dói-me a cabeça.|Não me sinto bem desde ontem.|Quando posso ser visto por um médico?|Queria marcar uma consulta.",
    "Pedi emprestado o livro na biblioteca.|Preciso de terminar este trabalho até sexta-feira.|Explique a pergunta mais uma vez.|Pode verificar a minha resposta?",
    "A reunião começa às dez.|Vou enviar o relatório hoje.|Tem alguma proposta nova?|Discutiremos este assunto amanhã.",
    "Procuro um apartamento de duas divisões.|Qual é o valor da renda mensal?|A internet está incluída?|Posso ver o apartamento no sábado?",
    "Esta camisa fica-me grande.|Tem um tamanho mais pequeno?|Guardei o talão.|Posso devolver o artigo?",
    "Hoje não tenho tempo.|Amanhã à tarde tenho disponibilidade.|Podemos encontrar-nos às três?|Envie-me a morada, por favor."
  ],
  "hi": [
    "मैं चाय मँगवाना चाहता हूँ।|बिना चीनी के, कृपया।|क्या आप बिल ला सकते हैं?|क्या मैं कार्ड से भुगतान कर सकता हूँ?",
    "बस कब आएगी?|क्या यह बस शहर के केंद्र तक जाती है?|मुझे एक टिकट चाहिए।|मैं अगले स्टॉप पर उतरूँगा।",
    "मैंने एक कमरा बुक किया है।|नाश्ता कितने बजे शुरू होता है?|कृपया कमरे की चाबी दीजिए।|मैं कल सुबह होटल छोड़ दूँगा।",
    "आज ठंड है।|दोपहर बाद बारिश हो सकती है।|अपना छाता ले जाइए।|कल मौसम ज़्यादा गर्म होगा।",
    "मेरे सिर में दर्द है।|कल से मेरी तबीयत ठीक नहीं है।|मैं डॉक्टर से कब मिल सकता हूँ?|मुझे मिलने का समय चाहिए।",
    "मैंने यह किताब पुस्तकालय से उधार ली है।|मुझे शुक्रवार तक यह काम पूरा करना है।|कृपया सवाल फिर से समझाइए।|क्या आप मेरा जवाब देख सकते हैं?",
    "बैठक दस बजे शुरू होगी।|मैं आज रिपोर्ट भेजूँगा।|क्या आपके पास कोई नया सुझाव है?|हम इस बारे में कल बात करेंगे।",
    "मैं दो कमरों का फ़्लैट ढूँढ़ रहा हूँ।|महीने का किराया कितना है?|क्या इंटरनेट का खर्च किराए में शामिल है?|क्या मैं शनिवार को फ़्लैट देख सकता हूँ?",
    "यह कमीज़ मुझे बड़ी है।|क्या इससे छोटा साइज़ है?|मैंने रसीद संभालकर रखी है।|क्या मैं यह सामान वापस कर सकता हूँ?",
    "आज मेरे पास समय नहीं है।|मैं कल दोपहर के बाद खाली हूँ।|क्या हम तीन बजे मिल सकते हैं?|कृपया मुझे पता भेज दीजिए।"
  ]
};

function question(prompt, choices, position, details={}) {
  return {prompt,options:choices.slice(1).toSpliced(position,0,choices[0]),answer:position,...details};
}

export function scenarioCourses(languages) {
  return languages.flatMap(({id:language})=>topics.map(([id,title,translations,task,readingPrompt,...readingOptions],topicIndex)=>{
    const texts=catalogs[language][topicIndex].split('|');
    const meanings=translations.split('|');
    const phrases=texts.map((text,index)=>({text,meaning:meanings[index]}));
    const prefix=language+'-scenario-'+id;
    const selectText=(index,position)=>question(
      'Маъносига мос жумлани танланг. '+meanings[index],
      [texts[index], ...texts.filter((_,i)=>i!==index)],position
    );
    const selectMeaning=(index,position, prompt, details)=>question(
      prompt,[meanings[index],...meanings.filter((_,i)=>i!==index)],position,{optionLanguage:'uz-Cyrl',...details}
    );
    return {
      id:prefix,language,icon:'◇',title,
      description:'Ибора, тинглаш, ўқиш, мустақил ёзув ва мавзу тести.',
      lessons:[
        {id:prefix+'-phrases',title:'Иборалар ва маънолар',intro:'Жумлаларни маъноси билан ўрганинг ва уларни ўзингиз ёзиб кўринг.',
          phrases,questions:texts.map((_,index)=>selectText(index,(index+1)%4))},
        {id:prefix+'-listening',title:'Тинглаб тушуниш',intro:'Ҳар бир саволда аудиони эшитинг ва ўзбекча маъносини танланг.',
          listening:texts,
          questions:[2,0,3,1].map((index,position)=>selectMeaning(index,position,'Эшитган жумлангизнинг маъносини танланг.',{audioIndex:index}))},
        {id:prefix+'-reading',title:'Матнни ўқиб тушуниш',intro:'Вазиятдаги тўртта жумлани ўқинг. Жавобларни матндаги маълумотдан топинг.',
          passage:texts.join(' '),
          questions:[question(readingPrompt,readingOptions,topicIndex%3,{optionLanguage:'uz-Cyrl'}),
            selectMeaning(1,2,'Матндаги иккинчи жумланинг маъносини танланг.'),
            selectMeaning(2,0,'Матндаги учинчи жумланинг маъносини танланг.')]},
        {id:prefix+'-writing',title:'Вазиятга мос ёзув',intro:'Аввал мустақил ёзинг. Кейин вазифага мос жумлаларни танлаш билан ўзингизни текширинг.',
          writingPrompt:task,questions:[selectText(2,1),selectText(3,3)]},
        {id:prefix+'-review',title:'Мавзу бўйича якуний тест',intro:'Мавзуни ёддан эслаб, таржима ва мазмун бўйича жавоб беринг.',
          questions:[selectMeaning(0,3,'Биринчи ўрганилган иборанинг маъносини танланг.',{cue:texts[0]}),
            selectText(1,0),selectText(3,2),
            question(readingPrompt,readingOptions,(topicIndex+1)%3,{optionLanguage:'uz-Cyrl',cue:texts.join(' ')})]}
      ]
    };
  }));
}


const uzReadingOptions=new Set(['Кутубхонада','Мактабда','Уйда','Тўққизда','Саккизда','Ўнда']);
export function latinCourse(course){
  return {...course,title:uzLatin(course.title),description:uzLatin(course.description),lessons:course.lessons.map(l=>({
    ...l,title:uzLatin(l.title),intro:uzLatin(l.intro),
    ...(l.writingPrompt?{writingPrompt:uzLatin(l.writingPrompt)}:{}),
    ...(l.phrases?{phrases:l.phrases.map(p=>({...p,meaning:uzLatin(p.meaning)}))}:{}),
    questions:l.questions.map(q=>({...q,prompt:uzLatin(q.prompt),
      ...(q.optionLanguage==='uz-Cyrl' || q.options.every(o=>uzReadingOptions.has(o))?
        {optionLanguage:'uz-Latn',options:q.options.map(uzLatin)}:{})}))
  }))};
}
export function localizeScenario(course,locale){
  if(locale==='uz-Latn') return latinCourse(course);
  const topicIndex=topics.findIndex(([id])=>course.id===course.language+'-scenario-'+id);
  if(topicIndex<0 || locale==='uz') return course;
  const translated=catalogs[locale][topicIndex].split('|');
  const source=course.lessons[0].phrases;
  const copy=messages[locale];
  const lessonTypes=['phrases','listening','reading','writing','review'];
  const title=topicName(locale,topicIndex,course.title);
  return {...course,title,description:copy.overview,lessons:course.lessons.map((lesson,lessonIndex)=>{
    const type=lessonTypes[lessonIndex];
    const questions=lesson.questions.map((q,index)=>{
      const lessonMeanings=source.map(item=>item.meaning);
      if(q.optionLanguage){
        const mapped=q.options.map(option=>translated[lessonMeanings.indexOf(option)]);
        if(mapped.every(Boolean)){
          return {...q,optionLanguage:locale,prompt:type==='listening'?copy.hear:copy.meaning,
            cue:type==='reading'?source[index].text:q.cue,options:mapped};
        }
        const [prompt,...choices]=scenarioReading(locale,topicIndex);
        return question(prompt,choices,q.answer,{optionLanguage:locale,...(q.cue?{cue:q.cue}:{})});
      }
      const original=source.findIndex(item=>item.text===q.options[q.answer]);
      return {...q,prompt:copy.translate+' '+translated[original]};
    });
    return {...lesson,title:copy[type],intro:copy.overview,questions,
      ...(lesson.phrases?{phrases:lesson.phrases.map((item,index)=>({...item,meaning:translated[index]}))}:{}),
      ...(lesson.writingPrompt?{writingPrompt:copy.writing+' · '+title+' — '+translated.join(' ')}:{})};
  })};
}
