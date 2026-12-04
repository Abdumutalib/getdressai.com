const sentences={
  "ar": [
    "درست أمس.",
    "ذهبت إلى السوق.",
    "لم أشترِ شيئًا.",
    "سأدرس غدًا.",
    "سأذهب إلى السوق.",
    "سأشتري خبزًا."
  ],
  "en": [
    "I studied yesterday.",
    "I went to the market.",
    "I didn’t buy anything.",
    "I’m going to study tomorrow.",
    "I’m going to go to the market.",
    "I’m going to buy some bread."
  ],
  "ru": [
    "Я учился / Я училась вчера.",
    "Я ходил на рынок / Я ходила на рынок.",
    "Я ничего не купил / Я ничего не купила.",
    "Завтра я буду учиться.",
    "Я пойду на рынок.",
    "Я куплю хлеб."
  ],
  "tr": [
    "Dün ders çalıştım.",
    "Pazara gittim.",
    "Hiçbir şey almadım.",
    "Yarın ders çalışacağım.",
    "Pazara gideceğim.",
    "Ekmek alacağım."
  ],
  "es": [
    "Ayer estudié.",
    "Fui al mercado.",
    "No compré nada.",
    "Mañana voy a estudiar.",
    "Voy a ir al mercado.",
    "Voy a comprar pan."
  ],
  "fr": [
    "J’ai étudié hier.",
    "Je suis allé au marché / Je suis allée au marché.",
    "Je n’ai rien acheté.",
    "Demain, je vais étudier.",
    "Je vais aller au marché.",
    "Je vais acheter du pain."
  ],
  "de": [
    "Ich habe gestern gelernt.",
    "Ich bin auf den Markt gegangen.",
    "Ich habe nichts gekauft.",
    "Morgen werde ich lernen.",
    "Ich werde auf den Markt gehen.",
    "Ich werde Brot kaufen."
  ],
  "zh": [
    "我昨天学习了。",
    "我去了市场。",
    "我什么都没买。",
    "我明天打算学习。",
    "我打算去市场。",
    "我打算买面包。"
  ],
  "ja": [
    "昨日、勉強しました。",
    "市場に行きました。",
    "何も買いませんでした。",
    "明日、勉強するつもりです。",
    "市場に行くつもりです。",
    "パンを買うつもりです。"
  ],
  "ko": [
    "어제 공부했어요.",
    "시장에 갔어요.",
    "아무것도 안 샀어요.",
    "내일 공부할 거예요.",
    "시장에 갈 거예요.",
    "빵을 살 거예요."
  ],
  "it": [
    "Ieri ho studiato.",
    "Sono andato al mercato / Sono andata al mercato.",
    "Non ho comprato niente.",
    "Domani studierò.",
    "Andrò al mercato.",
    "Comprerò del pane."
  ],
  "pt": [
    "Ontem estudei.",
    "Fui ao mercado.",
    "Não comprei nada.",
    "Amanhã vou estudar.",
    "Vou ao mercado.",
    "Vou comprar pão."
  ],
  "hi": [
    "मैंने कल पढ़ाई की।",
    "मैं बाज़ार गया। / मैं बाज़ार गई।",
    "मैंने कुछ नहीं खरीदा।",
    "मैं कल पढ़ूँगा। / मैं कल पढ़ूँगी।",
    "मैं बाज़ार जाऊँगा। / मैं बाज़ार जाऊँगी।",
    "मैं रोटी खरीदूँगा। / मैं रोटी खरीदूँगी।"
  ]
};
const explanations={
  "ar": [
    "Ўтган воқеа учун درست ва ذهبت шаклларига эътибор беринг. لم дан кейин ўтган ҳаракатнинг инкори ифодаланади.",
    "Бу мисолларда феъл олдига қўшилган سـ келажак ҳаракатини билдиради."
  ],
  "en": [
    "Мунтазам study феъли studied бўлади. Go феълининг ўтган шакли went. Didn’t дан кейин buy асосий шаклда қолади.",
    "Режани айтиш учун am/is/are + going to + феълнинг асосий шакли келади."
  ],
  "ru": [
    "Ўтган замонда биринчи шахснинг феъл шакли сўзловчи жинсига қараб ўзгаради. Масалан, ходил ва ходила.",
    "Буду + учиться давомли фаолиятни билдиради. Пойду ва куплю шакллари келажак ҳаракатини ёрдамчи феълсиз ифодалайди."
  ],
  "tr": [
    "Бу мисолларда тугалланган ҳаракат -tım ва -tim шаклларида келади. Almadım сўзида -ma инкорни билдиради.",
    "Бу режалар -acağım ва -eceğim шаклларида келади. Унлилар феъл ўзагига мослашади."
  ],
  "es": [
    "Estudié ва compré биринчи шахсда тугалланган ҳаракатни билдиради. Fui — ir феълининг ўтган замон шакли.",
    "Яқин режа учун voy a + феълнинг асосий шакли ишлатилади."
  ],
  "fr": [
    "Passé composé да étudier ва acheter билан avoir, aller билан être ишлатилган. Allé ёки allée сўзловчига мослашади.",
    "Яқин режа учун aller нинг тусланган шаклидан кейин асосий феъл келади. Масалан, je vais étudier."
  ],
  "de": [
    "Perfekt да gelernt ва gekauft билан haben, gegangen билан sein ишлатилган. Сифатдош гап охирида келади.",
    "Келаси замонни werden билан ифодалаганда асосий феъл одатда гап охирида келади."
  ],
  "zh": [
    "昨天 вақтни, феълдан кейинги 了 эса тугалланган ҳаракатни кўрсатади. Ўтган ҳаракатни инкор қилишда 没 келади.",
    "打算 кейинги ҳаракатни режалаштиришни билдиради. 明天 — эртага."
  ],
  "ja": [
    "Одобли нутқда ました ўтган ҳаракатни, ませんでした унинг инкорини ифодалайди.",
    "Феълнинг луғат шаклидан кейин つもりです келса, ният ёки режа ифодаланади."
  ],
  "ko": [
    "Бу гапларда -았어요 ёки -었어요 ўтган ҳаракатни билдиради. 안 феълдан олдин келиб инкорни англатади.",
    "Режани билдириш учун феълга -(으)ㄹ 거예요 шакли қўшилади."
  ],
  "it": [
    "Passato prossimo да studiare ва comprare билан avere, andare билан essere келади. Andato ёки andata сўзловчига мослашади.",
    "Studierò, andrò ва comprerò келаси замон биринчи шахс шаклларидир."
  ],
  "pt": [
    "Estudei ва comprei ўтган замоннинг биринчи шахс шакллари. Fui — ir феълининг ўтган замон шакли.",
    "Vou + асосий феъл режани билдиради. Vou ao mercado гапида йўналишни ao кўрсатади."
  ],
  "hi": [
    "कल ўтган ёки келаси кунни англатиши мумкин. Бу ерда ўтган замон шакллари маънони аниқлаштиради. गया ва गई сўзловчига мослашади.",
    "Келаси замон шаклининг -गा ва -गी охирлари сўзловчига мослашади. Бу гапларда कल «эртага» маъносида."
  ]
};
const topics=[
  {id:'past-events',title:'Кеча нима қилдингиз?',meanings:['Кеча ўқидим.','Бозорга бордим.','Ҳеч нарса сотиб олмадим.']},
  {id:'future-plans',title:'Эртанги режалар',meanings:['Эртага ўқийман.','Бозорга бораман.','Нон сотиб оламан.']}
];
export function practiceCourses(languages){
  return languages.map(({id:language})=>{
    const lessons=topics.map(({id,title,meanings},topic)=>{
      const texts=sentences[language].slice(topic*3,topic*3+3);
      const phrases=texts.map((text,index)=>({text,meaning:meanings[index]}));
      const questions=phrases.map(({meaning},index)=>{
        const order=topic===0?[2,0,1]:[1,2,0];
        return {prompt:meaning,options:order.map(i=>texts[i]),answer:order.indexOf(index)};
      });
      return {id:language+'-'+id,title,intro:explanations[language][topic],phrases,questions};
    });
    const [past,future]=lessons;
    const pool=[...past.phrases,...future.phrases];
    return {
      id:language+'-time-practice',language,icon:'↻',title:'Ўтган воқеалар ва режалар',
      description:'Кечаги ишларни айтиб беринг ва эртанги режаларингизни тушунтиринг.',
      lessons:[...lessons,{
        id:language+'-time-final', title:'Вақт ва режа · Якуний машқ',
        intro:'Кечаги воқеа билан эртанги режани ажратинг. Сўнг ўзингиз ҳақингизда ёзинг.',
        writingPrompt:'Шу тилда тўрт жумла ёзинг. Кеча қилган ва қилмаган ишингиз ҳақида иккита, эртанги режаларингиз ҳақида иккита жумла тузинг.',
        questions:pool.map(({meaning},index)=>{
          const base=index%3;
          const items=[pool[base].text,pool[base+3].text,pool[(base+1)%3+(index>=3?3:0)].text];
          const shift=index%3;
          return {prompt:meaning,options:items.slice(shift).concat(items.slice(0,shift)),answer:((index>=3?1:0)-shift+3)%3};
        })
      }]
    };
  });
}

