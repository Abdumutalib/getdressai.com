import {scenarioCourses} from './scenarios.mjs';
import {practiceCourses} from './time-practice.mjs';
import {structuredCourses} from './structured.mjs';
import {conversationCourses} from './conversation.mjs';
export const letters = [...'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'];
const names = 'Алиф,Ба,Та,Са,Жим,Ҳа,Хо,Дал,Зал,Ро,Зай,Син,Шин,Сод,Дод,То,Зо,Айн,Ғайн,Фа,Қоф,Каф,Лам,Мим,Нун,Ҳа,Вов,Йа'.split(',');
export const alphabet = letters.map((letter, index) => ({
  letter, name: names[index], joinsNext: !'ادذرزو'.includes(letter)
}));
const arabicCourses = [
  {id:'alphabet', icon:'أ', title:'Араб алифбоси', description:'28 ҳарф ва уларнинг сўздаги шакллари.', lessons:[
    {id:'letters', title:'28 ҳарфни таниш', intro:'Ҳарфни танлаб, алоҳида, бош, ўрта ва охирги шаклларини кўринг.', kind:'alphabet',
     questions:[{prompt:'Қайси ҳарф Ба?', options:['ت','ب','ن'], answer:1},{prompt:'Қайси ҳарф Мим?',options:['ل','ه','م'],answer:2},{prompt:'Қайси ҳарф Қоф?', options:['ق','ك','ف'],answer:0}]}
  ]},
  {id:'grammar', icon:'◈', title:'Ҳаракатлар', description:'Қисқа унлилар ва ёзувдаги белгилар.', lessons:[
    {id:'vowels', title:'Фатҳа, касра ва дамма', intro:'Фатҳа ҳарф устида, касра остида ва дамма устида ёзилади.', examples:['بَ','بِ','بُ'],
     questions:[{prompt:'Қайси белгили ҳарфда касра бор?',options:['بُ','بَ','بِ'], answer:2},{prompt:'Қайси белгили ҳарфда дамма бор?',options:['بُ','بِ','بَ'],answer:0}]},
    {id:'marks', title:'Сукун, шадда ва танвин', intro:'Сукун қисқа унли йўқлигини, шадда ундош иккиланишини билдиради. Танвин одатда сўз охирида н товушини ифодалайди.',examples:['بْ','بَّ','بٌ'],
     questions:[{prompt:'Қайси шаклда сукун бор?',options:['بَّ','بْ','بٌ'],answer:1}]}
  ]},
  {id:'reading', icon:'◫', title:'Ҳижоий ўқиш', description:'Ҳарфларни қўшиб қисқа сўзларни ўқиш.', lessons:[
    {id:'words', title:'Ҳарфдан сўзга', intro:'Араб ёзуви ўнгдан чапга ўқилади. Ҳарфлар бирикканда шакли ўзгариши мумкин.', examples:['بَاب','بَيْت','قَلَم'],
     questions:[{prompt:'Қайси сўз Бa ҳарфи билан бошланмайди?',options:['قَلَم','بَاب','بَيْت'],answer:0}]}
  ]}
];
const phraseSets = [
  [
    "en",
    "Инглиз тили",
    "English",
    "Hello",
    "Thank you",
    "Goodbye",
    "Please"
  ],
  [
    "ru",
    "Рус тили",
    "Русский",
    "Здравствуйте",
    "Спасибо",
    "До свидания",
    "Пожалуйста"
  ],
  [
    "tr",
    "Турк тили",
    "Türkçe",
    "Merhaba",
    "Teşekkür ederim",
    "Hoşça kal",
    "Lütfen"
  ],
  [
    "es",
    "Испан тили",
    "Español",
    "Hola",
    "Gracias",
    "Adiós",
    "Por favor"
  ],
  [
    "fr",
    "Француз тили",
    "Français",
    "Bonjour",
    "Merci",
    "Au revoir",
    "S’il vous plaît"
  ],
  [
    "de",
    "Немис тили",
    "Deutsch",
    "Guten Tag",
    "Danke",
    "Auf Wiedersehen",
    "Bitte"
  ],
  [
    "zh",
    "Хитой тили (мандарин)",
    "中文",
    "你好",
    "谢谢",
    "再见",
    "请"
  ],
  [
    "ja",
    "Япон тили",
    "日本語",
    "こんにちは",
    "ありがとうございます",
    "さようなら",
    "お願いします"
  ],
  [
    "ko",
    "Корейс тили",
    "한국어",
    "안녕하세요",
    "감사합니다",
    "안녕히 가세요",
    "부탁합니다"
  ],
  [
    "it",
    "Италян тили",
    "Italiano",
    "Ciao",
    "Grazie",
    "Arrivederci",
    "Per favore"
  ],
  [
    "pt",
    "Португал тили",
    "Português",
    "Olá",
    "Obrigado / Obrigada",
    "Adeus",
    "Por favor"
  ],
  [
    "hi",
    "Ҳинд тили",
    "हिन्दी",
    "नमस्ते",
    "धन्यवाद",
    "अलविदा",
    "कृपया"
  ]
];
const meanings = ['Салом', 'Раҳмат', 'Хайр', 'Илтимос'];
export const languages = [
  {id:'ar', name:'Араб тили', native:'العربية', dir:'rtl'},
  ...phraseSets.map(([id,name,native])=>({id,name,native,dir:'ltr'}))
];
const introductoryCourses = [
  ...arabicCourses.map(course=>({...course, language:'ar'})),
  ...phraseSets.map(([language,name,native,...phrases])=>({
    id:language+'-basics', language, icon:native.slice(0,2),
    title:'Кундалик иборалар',
    description:'Саломлашиш, миннатдорлик ва хайрлашиш.',
    lessons:[{
      id:language+'-greetings', title:'Саломлашиш ва одоб',
      intro:'Ибора ва маъносини ўқинг, кейин тестни ишланг.',
      phrases:phrases.map((text,index)=>({text, meaning:meanings[index]})),
      questions:[
        {prompt:'«Салом» маъносидаги иборани танланг.',options:[phrases[2],phrases[0],phrases[1]],answer:1},
        {prompt:'«Раҳмат» маъносидаги иборани танланг.',options:[phrases[1],phrases[3],phrases[0]],answer:0},
        {prompt:'«Хайр» маъносидаги иборани танланг.',options:[phrases[3],phrases[1],phrases[2]],answer:2},
        {prompt:'«Илтимос» маъносидаги иборани танланг.',options:[phrases[0],phrases[3],phrases[2]],answer:1}
      ]
    }]
  })),
  ...conversationCourses(languages)
];
export const courses = [...introductoryCourses, ...structuredCourses(languages,introductoryCourses), ...practiceCourses(languages), ...scenarioCourses(languages)];
export const lessons = courses.flatMap(course => course.lessons);
export function grade(lesson, answers) {
  if (!Array.isArray(answers) || answers.length !== lesson.questions.length ||
      answers.some((answer, i) => !Number.isInteger(answer) || answer < 0 || answer >= lesson.questions[i].options.length)) return null;
  const results = lesson.questions.map((question, i) => question.answer === answers[i]);
  return {results, score: results.filter(Boolean).length, total:results.length};
}






