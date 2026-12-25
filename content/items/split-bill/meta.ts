import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "split-bill",
  title: "Split Bill",
  description: "A restaurant bill split between the people who were there. Give each line to one or more of them, add the tip and any charge, say who paid, and read who owes whom. The parts add up to the total to the last cent, for every line and every person, also in currencies without cents.",
  section: "Blocks",
  category: "Billing",
  usedFor: ["Dinner with friends", "Shared flats and weekends away", "Paying by the seat at a table"],
  examples: [
    { title: "Split Bill", controls: [], registry: ["split-bill"] },
    { title: "Yen, and two who paid", controls: [], registry: ["split-bill"] },
    { title: "From an empty table", controls: ["Read a receipt"], registry: ["split-bill"] }
  ],
  registry: ["split-bill"],
  props: [
    {
      title: "SplitBill",
      rows: [
        { name: "value / defaultValue", type: "BillValue", default: "- / an empty bill", description: "{ people, items, tax, tip, paid }, amounts in whole minor units; fractions are rounded. A defaultValue that arrives late is taken up as long as nobody has changed anything." },
        { name: "onValueChange", type: "(value, result) => void", description: "After every change, with everything it comes to: each person, tip, total and who owes whom." },
        { name: "label / title", type: "string / ReactNode", default: "required / \"The bill\"", description: "The name for screen readers; the words over the lines." },
        { name: "currency / locale", type: "string / string", default: "\"EUR\" / \"en-US\"", description: "ISO 4217 code and how amounts are written." },
        { name: "tipOptions / taxLabel", type: "number[] / string", default: "[0, 10, 15] / \"Tax\"", description: "Percentages offered; what the added charge is called." },
        { name: "editable", type: "boolean", default: "true", description: "Whether lines and people can be added and taken away. Who had what can always be changed." },
        { name: "className", type: "string", description: "Added to the outer element." }
      ]
    },
    {
      title: "BillItem",
      rows: [
        { name: "id, name, amount", type: "string, string, number", default: "required", description: "Price of the whole line in minor units. Negative for a discount, which goes back to those who share it." },
        { name: "quantity", type: "number", description: "Shown before the name. The amount already counts them all." },
        { name: "shares", type: "Record<personId, number>", default: "required", description: "Parts: { ana: 1, ben: 1 } is half each, { ana: 2, ben: 1 } two thirds and one third. {} is nobody yet." }
      ]
    },
    {
      title: "Helpers in split-bill-utils.ts",
      rows: [
        { name: "computeBill", type: "(bill) => BillResult", description: "The whole sum without React. Run it on the server before you ask anybody for money." },
        { name: "splitAmount / settle", type: "(total, weights, carry?) => number[] / (balances) => Transfer[]", description: "A whole number split by weights with nothing lost; the hand-overs that settle a list of balances." }
      ]
    }
  ],
  handles: [
    "Three people share 10.00: one pays 3.34. On the next line somebody else gets the extra cent, so nobody is rounded up all evening.",
    "Tip and charge are shared by what each has ordered. With nothing ordered yet they are shared evenly.",
    "Lines nobody has taken are kept apart with their part of the tip, and Share the rest gives them to everybody.",
    "Somebody had two of the three beers: Uneven gives them more parts.",
    "Several people paid: the amounts have to add up to the bill, and it says how much is missing or too much.",
    "Take a person away and their lines go back to the others, or to nobody.",
    "Amounts are typed the way the locale writes them, or pasted in any common form. A minus before the price of a new line makes it a discount."
  ],
  states: [
    { state: "Line added or taken off", moves: "It slides in or folds away, and all sums follow", timing: "410ms / 120ms" },
    { state: "Person opened", moves: "Their lines unfold under the name", timing: "410ms" },
    { state: "Nobody yet", moves: "An amber row names the lines that are still open", timing: "at once" }
  ],
  worksWith: [
    { slug: "money-input", title: "Money Input", note: "One large amount. This item uses its number formats." },
    { slug: "receipt-card", title: "Receipt Card", note: "The bill once it is paid." }
  ],
  notes: [
    { title: "How the cents are shared", paragraphs: ["Every split uses the largest-remainder rule: each part is rounded down, and the cents that are left go to those who lost most by it. What rounding has cost each person so far is carried to the next line, so a person ends within about a cent of the exact amount, however long the bill is."] },
    { title: "Which one to use", paragraphs: ["Work costs that somebody has to approve belong in an [Expense Report](/docs/expense-report)."] }
  ],
  whenToUse: ["One bill, several people, different orders."],
  whenNotToUse: ["A running tab over weeks between the same people: store each bill and use settle on the sums.", "An equal split of one amount: splitAmount alone does it."]
};

export default meta;
