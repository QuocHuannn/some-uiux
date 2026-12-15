import type { AiTranslateLanguageCode, AiTranslateRequest } from "@/components/ui/some-uiux/ai-translate/ai-translate";

type Versions = Partial<Record<AiTranslateLanguageCode, string>>;

/** A shift lead's update, written in Spanish, with the versions a model would return. */
export const ROUTE_UPDATE: Versions = {
  es: "Hola equipo, el nuevo mapa de rutas 3.8 del almacén ya está activo en el turno de mañana. Las recogidas por pedido bajaron de 14 a 9 minutos de media. ¿Podéis avisar a los repartidores de noche antes del viernes? Muchas gracias por todas las pruebas de esta semana.",
  en: "Hi team, the new warehouse route map 3.8 is now live on the morning shift. Picking time per order dropped from 14 to 9 minutes on average. Could you let the night drivers know before Friday? Many thanks for all the testing this week.",
  fr: "Bonjour l'équipe, la nouvelle carte des tournées 3.8 de l'entrepôt est en service pour l'équipe du matin. Le temps de préparation par commande est passé de 14 à 9 minutes en moyenne. Pouvez-vous prévenir les livreurs de nuit avant vendredi ? Merci beaucoup pour tous les tests de cette semaine.",
  de: "Hallo zusammen, die neue Routenkarte 3.8 für das Lager läuft jetzt in der Frühschicht. Die Kommissionierzeit pro Auftrag ist im Schnitt von 14 auf 9 Minuten gesunken. Könnt ihr die Fahrer der Nachtschicht bis Freitag informieren? Vielen Dank für die vielen Tests in dieser Woche.",
  pt: "Olá, equipe! O novo mapa de rotas 3.8 do armazém já está ativo no turno da manhã. O tempo de separação por pedido caiu de 14 para 9 minutos em média. Vocês podem avisar os motoristas do turno da noite antes de sexta? Muito obrigado por todos os testes desta semana.",
  ja: "チームの皆さん、倉庫の新しいルートマップ3.8が朝のシフトで稼働しました。注文あたりのピッキング時間は平均14分から9分に短縮されました。金曜日までに夜間のドライバーに伝えてもらえますか？今週のテストへの協力に本当に感謝します。",
  ar: "مرحبًا يا فريق، خريطة مسارات المستودع الجديدة 3.8 تعمل الآن في الوردية الصباحية. انخفض وقت تجهيز الطلب من 14 إلى 9 دقائق في المتوسط. هل يمكنكم إبلاغ سائقي الوردية الليلية قبل يوم الجمعة؟ شكرًا جزيلًا على كل الاختبارات هذا الأسبوع.",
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
