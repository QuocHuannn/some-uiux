import type { AiTranslateLanguageCode, AiTranslateRequest } from "@/components/ui/some-uiux/ai-translate/ai-translate";

type Versions = Partial<Record<AiTranslateLanguageCode, string>>;

/** A night supervisor's handover note, written in Spanish, with the versions a model would return. */
export const HANDOVER_NOTE: Versions = {
  es: "La cámara frigorífica del muelle 2 dio la alarma dos veces esta noche. He pasado los palés de lácteos al muelle 4 y he dejado un aviso pegado en la puerta. Mantenimiento viene a las 11:00; hasta entonces, que nadie la abra, por favor.",
  en: "The cold room on dock 2 set off its alarm twice overnight. I moved the dairy pallets to dock 4 and taped a notice to the door. Maintenance is coming at 11:00; until then, please nobody open it.",
  fr: "La chambre froide du quai 2 a déclenché son alarme deux fois cette nuit. J'ai déplacé les palettes de produits laitiers au quai 4 et collé un avis sur la porte. La maintenance passe à 11 h 00 ; d'ici là, que personne ne l'ouvre, s'il vous plaît.",
  de: "Der Kühlraum an Rampe 2 hat heute Nacht zweimal Alarm ausgelöst. Ich habe die Molkereipaletten an Rampe 4 gebracht und einen Hinweis an die Tür geklebt. Die Wartung kommt um 11:00 Uhr; bis dahin bitte nicht öffnen.",
  pt: "A câmara fria da doca 2 disparou o alarme duas vezes esta noite. Levei os paletes de laticínios para a doca 4 e colei um aviso na porta. A manutenção chega às 11:00; até lá, por favor, ninguém a abra.",
  ja: "2番ドックの冷蔵室で、昨夜アラームが2回鳴りました。乳製品のパレットは4番ドックに移し、扉に貼り紙をしてあります。11時に保守担当が来るので、それまでは誰も開けないでください。",
  ar: "انطلق إنذار غرفة التبريد في الرصيف 2 مرتين الليلة الماضية. نقلت منصات منتجات الألبان إلى الرصيف 4 وألصقت تنبيهًا على الباب. سيأتي فريق الصيانة الساعة 11:00، وحتى ذلك الحين يرجى ألا يفتحها أحد.",
};

/** A thread where every message arrives in a different language. */
export const THREAD: { id: string; author: { name: string; role: string }; timestamp: string; lang: AiTranslateLanguageCode; versions: Versions }[] = [
  {
    id: "m1",
    author: { name: "Dalia Haddad", role: "Support, Amman" },
    timestamp: "Tue 08:12",
    lang: "ar",
    versions: {
      ar: "وصلتنا ثلاث شكاوى صباح اليوم عن تأخر الطلبات في المنطقة الشمالية. هل تغيّر شيء في جدول الشاحنات؟",
      en: "We got three complaints this morning about late orders in the northern zone. Did something change in the truck schedule?",
      de: "Heute Morgen kamen drei Beschwerden über verspätete Bestellungen in der Nordzone. Hat sich etwas am Lkw-Fahrplan geändert?",
      ja: "今朝、北部エリアの配送遅延について苦情が3件ありました。トラックの運行表に何か変更がありましたか？",
    },
  },
  {
    id: "m2",
    author: { name: "Kenji Arakawa", role: "Fleet planning" },
    timestamp: "Tue 08:20",
    lang: "ja",
    versions: {
      ja: "はい、北部ルートは昨日から2台体制になりました。午後の便を1本追加して調整します。",
      en: "Yes, the northern route has run with two trucks since yesterday. We will add one afternoon run to make up for it.",
      de: "Ja, die Nordroute fährt seit gestern mit zwei Lkw. Wir ergänzen eine Nachmittagsfahrt, um das auszugleichen.",
      ar: "نعم، يعمل المسار الشمالي بشاحنتين منذ الأمس. سنضيف رحلة واحدة بعد الظهر لتعويض ذلك.",
    },
  },
  {
    id: "m3",
    author: { name: "Lena Brandt", role: "Operations lead" },
    timestamp: "Tue 08:31",
    lang: "de",
    versions: {
      de: "Danke euch beiden. Ich schreibe den betroffenen Kunden heute noch eine kurze Nachricht.",
      en: "Thanks to you both. I will send the affected customers a short note today.",
      ja: "お二人ともありがとう。影響を受けたお客様には今日中に短いお知らせを送ります。",
      ar: "شكرًا لكما. سأرسل اليوم رسالة قصيرة إلى العملاء المتأثرين.",
    },
  },
];

/**
 * A stand-in for a streaming model call: yields the ready text in small deltas with a little jitter and stops the
 * moment the signal aborts. `fail` throws after a short wait instead, the way a timed-out request would.
 */
export async function* streamVersion(versions: Versions, { to, signal }: AiTranslateRequest, fail = false): AsyncGenerator<string> {
  const pause = (ms: number) =>
    new Promise<void>((resolve, reject) => {
      const t = setTimeout(resolve, ms);
      signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
    });
  await pause(320);
  if (fail) throw new Error("The translation service timed out.");
  const full = versions[to];
  if (!full) throw new Error("This language is not supported for this message.");
  const step = to === "ja" ? 6 : 14;
  for (let i = 0; i < full.length; i += step) {
    yield full.slice(i, i + step);
    await pause(18 + ((i / step) % 3) * 6);
  }
}
