/** @registry part-of="template-magazine" */
/** What the page shows, and a made-up magazine about public things to fill it. Replace MAGAZINE with yours. */

/**
 * One piece of an article. Text may hold *emphasis* and [^1], which places note 1 of the article.
 * `art` names a drawing in the `art` map handed to the page.
 */
export type Block =
  | { p: string }
  | { h: string }
  | { quote: string; who?: string }
  | { figure: string; alt: string; caption: string; wide?: boolean };

export interface Article {
  id: string;
  title: string;
  /** One or two sentences under the title. */
  standfirst: string;
  by: string;
  /** The people who drew, photographed or translated it. */
  credit?: string;
  section: string;
  issue: number;
  /** Name of its drawing. */
  art?: string;
  body: Block[];
  /** Margin notes, in order. */
  notes?: string[];
  /** Extra words that should find it: things it is about but does not say. */
  tags?: string[];
}

export interface Plan {
  id: string;
  name: string;
  includes: string;
  price: number;
  /** "a year", "once". */
  per: string;
  /** Needs an address, and postage by region. */
  print: boolean;
  /** Under the button: how it is paid, and how it ends. */
  terms: string;
  /** What happens once it is paid, for the thank you. */
  then: string;
}

export interface Magazine {
  name: string;
  about: string;
  /** `spot` is the second colour of the issue: [colour, text on it]. Everything else is black and paper. */
  issue: { number: number; theme: string; date: string; next: string; spot: [colour: string, text: string] };
  locale: string;
  currency: string;
  articles: Article[];
  /** Who goes where on the front. The rest of the current issue is reachable from the contents. */
  front: { lead: string; second: string; third: string; shorts: string[]; shortsTitle: string; older: string[] };
  /** Said to someone whose search found nothing and who could write in. */
  tips: string;
  /** Things people look for, offered when a search finds nothing. */
  tryThese: string[];
  plans: Plan[];
  /** Postage for a year of print, by region. One copy pays a quarter. */
  postage: { id: string; name: string; price: number }[];
  /** Why anyone should pay when everything can be read for free. */
  why: string;
  email: string;
  imprint: string;
}

export const MAGAZINE: Magazine = {
  name: "Handrail",
  about: "A magazine about things that belong to everyone",
  issue: { number: 14, theme: "Sitting down", date: "Winter 2026", next: "Issue 15 is about doors. It leaves the printer on 4 March.", spot: ["#d3f01a", "#141614"] },
  locale: "en-GB",
  currency: "EUR",
  front: { lead: "the-arm-in-the-middle", second: "eleven-minutes", third: "drain-covers", shorts: ["press-and-wait", "no-ball-games", "spare-benches"], shortsTitle: "For the length of a bus ride", older: ["last-fountain", "double-lines"] },
  tips: "About a third of every issue starts that way.",
  tryThese: ["bench", "lift", "paint", "sign", "water"],
  articles: [
    {
      id: "the-arm-in-the-middle",
      title: "The arm in the middle",
      standfirst: "A bench in Halden Park has three armrests. Two are for arms. We followed the third from a committee room to the park, and met the man who takes it off again.",
      by: "Ines Falkenrath",
      credit: "Drawings by Joao Pires",
      section: "Objects",
      issue: 14,
      art: "bench",
      tags: ["homeless", "sleep", "park", "hostile design", "furniture", "council"],
      body: [
        { p: "The bench stands on the east side of Halden Park, facing the pond, and it is a good bench. The slats are larch. The back leans at the angle your own back would choose. You can sit on it for an hour without thinking about it, which is the highest thing that can be said of a bench." },
        { p: "It is 180 centimetres long, and there is an armrest exactly in the middle of it. Nobody I asked had ever put an arm on it. It is too low, and it is in the wrong place: two people who know each other do not want it between them, and two people who don’t already have an empty seat to do the job." },
        { p: "I started asking who put it there. It took me four months, eleven phone calls and one very good lunch to find out.[^1]" },
        { h: "Item nine" },
        { p: "The arm arrives in the minutes of the parks committee on a Tuesday in February 2009, as item nine of eleven. *Seating, Halden Park, replacement of.* Twenty-two benches had rotted through. The supplier offered a model in two versions, and the clerk wrote down the difference in one line: “with or without central divider, no difference in price.”" },
        { p: "Nobody proposed the divider. Nobody argued against it either. The minutes record a question from a Mr Osei about whether the wood would be oiled, and an answer (yes, every second spring). Then comes the vote, seven to none, for the version with the divider. The whole item took six minutes." },
        { p: "I found Mr Osei. He is eighty-one and still oils his own garden table every second spring. He remembered the larch. When I showed him a photograph of the bench he looked at it for some time." },
        { quote: "We thought it was an extra. You don’t say no to an extra.", who: "Emmanuel Osei, parks committee, 2003 to 2015" },
        { h: "Sixty-one centimetres" },
        { p: "A divider in the middle of a 180-centimetre bench leaves two places of about 85 centimetres once you take off the arm itself and the arms at the ends. That is generous for one person and tight for a person with a bag. It is also, and this is the point of it, half of what you need to lie down on.[^2]" },
        { figure: "bench-plan", alt: "Front view of the bench with its measurements: 180 centimetres long, 85 centimetres between the end arm and the middle arm, and the seat 45 centimetres from the ground", caption: "The Halden bench, model 4 with central divider. The outline behind it is an adult of 172 cm, lying down, drawn to the same scale.", wide: true },
        { p: "The supplier’s catalogue does not say so. It says the divider “encourages considerate use” and “helps users to stand”. The second is a real thing: an arm to push on is what makes a bench usable for somebody with bad knees, and any occupational therapist will tell you so. But they will also tell you that the arm has to be at the end, where you can turn toward it, and about 65 centimetres from the ground. This one is at 61, in the middle, and shaped like a loop, so there is nothing flat to press on.[^3]" },
        { p: "I asked the supplier for the drawings. A patient woman named Rosalind, who has drawn benches for nineteen years, sent them the same afternoon with a note. The first divider she ever drew was for a hospital waiting room, because patients had asked for something to hold. The hospital put it at the end of every row. “Then somebody in sales saw that it could go in the middle,” she wrote, “and I have been drawing it in the middle ever since.”" },
        { h: "What it is like at night" },
        { p: "I went to the park on a Thursday in November, at eleven, with a flask. It was four degrees. Of the twenty-two benches, nineteen were empty and two had couples on them, one at each end, politely divided." },
        { p: "On the last one, by the boathouse, somebody was asleep. He had solved the armrest with a rucksack, a folded blanket and what must have been practice: his shoulders on one side, his knees over the loop, his feet on the other. It did not look comfortable. It looked like a man asleep on a bench with an armrest in the middle.[^4]" },
        { p: "So that is what it does, on the evidence of one night. It does not stop anyone from sleeping there. It makes it hurt more, and it makes the rest of us sit a little further apart." },
        { h: "Four bolts" },
        { p: "Every one of these dividers is held on by four M10 bolts with a dome nut. I know this because of Anders Vik, who has looked after the furniture in this park for twenty-six years, and who carries a 17-millimetre spanner in his left pocket." },
        { p: "When a slat breaks, Anders has to take the arm off to get at it. It is a ten-minute job. The rule is that he puts the arm back. He was careful to tell me that he always follows the rule. He was also careful to tell me that the arms get damaged, that a damaged arm has to be reported, that the replacements come from another country, and that the form for ordering one is long." },
        { p: "There are now five benches in Halden Park with four small holes in the middle slat, neatly filled and oiled. You would not notice unless you were looking. On a dry Sunday they are the first ones to fill up. I watched three people sit down on one of them, in a row, sharing a bag of oranges, and nobody had an arm between them." },
        { p: "I asked Anders which bench was his favourite. He thought it was a strange question. Then he walked me to the one by the boathouse and we sat on it for a while, in the middle." },
      ],
      notes: [
        "The lunch was herring. The clerk who kept the minutes from 2004 to 2017 kept everything else as well, in boxes, in her garage.",
        "An adult needs a little more than their own height to lie flat. With knees bent, about 140 cm will do. The middle arm is placed so that neither half gives you that.",
        "The town’s own guide for accessible paths, printed in 2011, asks for benches with arms at both ends. It does not mention the middle.",
        "I did not wake him or photograph him. I left the flask.",
      ],
    },
    {
      id: "eleven-minutes",
      title: "Eleven minutes with the last lift attendant in town",
      standfirst: "The lift between the lower and upper town takes 48 seconds. Teodora Bek has ridden in it for thirty-three years.",
      by: "Kwabena Lund",
      section: "People",
      issue: 14,
      art: "lift",
      tags: ["elevator", "work", "stairs", "job"],
      body: [
        { p: "There are 214 steps from Kaplan Street to the upper town, or there is Teodora. She sits on a wooden stool to the left of the doors, she presses the button, and she says the name of the floor, although there are only two." },
        { p: "“People ask me what I do all day. I ask them what floor. Then they laugh and they have forgotten the question.”" },
        { p: "The lift opened in 1931. It was built to need an attendant, because the first one had a lever instead of buttons and could be stopped a hand’s breadth too high. The buttons came in 1968. The attendant stayed, at first because of the union, then because of a mayor who was afraid of lifts, and now because of a petition with nine thousand names on it, in a town of twenty-one thousand." },
        { h: "A shift" },
        { p: "I rode with her on a wet Wednesday, up and down, for eleven minutes at a time. That is how long it takes before somebody needs her to stop talking to me. In my first eleven minutes she held the doors for a man who was still on the far side of the street, told two schoolgirls that their bus had been moved, took charge of a parcel, and lent an umbrella with a number painted on the handle. There are fourteen umbrellas. She has lost three since 1998." },
        { quote: "A button knows where you want to go. It doesn’t know that your mother is in hospital up there.", who: "Teodora Bek" },
        { p: "The town did the sums in 2019. An attendant for both shifts costs as much as resurfacing two hundred metres of road every year. The engineer who presented the figure added, without being asked, that the lift had not been vandalised once in eighty-eight years, that the camera they would need instead was not free, and that his grandmother used it." },
        { h: "What happens next" },
        { p: "Teodora retires in June. The post has been advertised. There were 160 applications, one from a man who has a doctorate in vertical transport and one from a former passenger, now twenty-four, who wrote only that she had been told about the bus once and had never forgotten it." },
        { p: "I asked what the new person should know. She thought about it from the bottom to the top." },
        { p: "“The floor is cold,” she said. “Bring a cushion.” Then the doors opened, and she said the name of the floor." },
      ],
    },
    {
      id: "drain-covers",
      title: "How to read a drain cover",
      standfirst: "The pattern keeps you from slipping. The rest of it is a letter from the people who put it there.",
      by: "Mei Sorensen",
      credit: "Rubbings by the author",
      section: "Objects",
      issue: 14,
      art: "covers",
      tags: ["manhole", "street", "iron", "sewer", "water"],
      body: [
        { p: "Take a sheet of thin paper and a wax crayon, wait for a dry morning, and kneel down in the street. People will step around you. After two minutes you have a rubbing, and it will tell you more than you expected." },
        { h: "Start with the studs" },
        { p: "The raised pattern exists for one reason: smooth iron is lethal in the rain. Everything beyond that is taste. Foundries used to have pattern books, and a town would pick one the way you pick wallpaper. Squares are the cheapest to cast. Rings mean somebody cared. If the studs in the middle are worn flat and the ones at the edge are not, a bus lane has moved." },
        { figure: "covers-plate", alt: "Three drain covers side by side: one with rings of studs, one with wedges turning round the centre, and one with a plain grid", caption: "Rings (before 1920), wedges (the 1930s) and a grid (since 1974), all from the same crossing.", wide: true },
        { h: "Then the letters" },
        { p: "A letter on its own is what lies below. In our town W is clean water, S is the sewer, R is rain, and T is telephone, though the telephone moved out years ago and the hole is empty. It is not a standard: the next town along uses K for the sewer, and nobody there can tell you why.[^1]" },
        { p: "A name in full is the foundry. Ours closed in 1983. There are still 1,140 of its covers in use, which is the only monument it has, and you can walk on it." },
        { h: "Last, the notch" },
        { p: "There is always one, sometimes two, at the rim. It is where the lifting key goes. If it is packed hard with dirt, nobody has been down there for years. If it is clean, somebody was there last week, under the street, making sure you never have to think about any of this." },
      ],
      notes: ["My best guess is that K is for *kanal*. Their archivist’s best guess is that K is for Kurt, who ordered them."],
    },
    {
      id: "press-and-wait",
      title: "Press and wait",
      standfirst: "The button at the crossing outside our office does nothing between seven in the morning and seven at night. We asked if they could make it honest.",
      by: "Tunde Marchetti",
      section: "Rules",
      issue: 14,
      art: "button",
      tags: ["traffic", "pedestrian", "crossing", "light", "road"],
      body: [
        { p: "You press it, a small lamp says WAIT, and you wait. In the daytime the lights on Orchard Road run on a fixed cycle of ninety seconds. The green man comes round whether you press or not. Only at night does the button call him." },
        { p: "I learned this from the engineer who programs the junction, a cheerful man who was surprised that anyone minded. “The lamp is true,” he said. “It says wait. You do have to wait.”" },
        { p: "We asked whether it could stay dark in the daytime. He tried it, for a fortnight, for us. Complaints went up from two a week to thirty-one. People thought the button was broken, and a broken button is worse than a slow one: some of them stopped waiting and crossed." },
        { p: "So the lamp is back. It does not call the green man. It tells you that somebody has thought about you being here, and that turns out to be worth ninety seconds of most people’s time." },
        { p: "We have asked for one change, and it is being considered: that at night, when the button does work, the lamp should say THANK YOU." },
      ],
    },
    {
      id: "no-ball-games",
      title: "No ball games",
      standfirst: "The sign has been on the wall in Fuller Court since 1977. The rule behind it ended in 1991.",
      by: "Priya Castellanos",
      section: "Rules",
      issue: 14,
      art: "sign",
      tags: ["children", "play", "football", "housing", "wall"],
      body: [
        { p: "The wall is nine metres wide, brick, with no windows, and it faces a flat piece of tarmac. If you set out to build a place to kick a ball against, you would build this. In 1977 the housing office put up a sign that said not to." },
        { p: "There was a by-law then, and a fine of two pounds. The by-law was dropped with four hundred others in 1991. The sign was not dropped, because nobody is in charge of taking signs down. There is a form for putting one up." },
        { p: "I sat there for an afternoon. Nineteen children played football under the sign. They use it: above the top edge is out, below it is in, and hitting the word BALL counts double." },
        { p: "I told the housing office, and they were good about it. They offered to remove the sign that week. The children sent a delegation of three to say that they would rather keep it." },
      ],
    },
    {
      id: "spare-benches",
      title: "Where the spare benches go",
      standfirst: "A yard behind the bus depot holds 340 of them. You can have one, if you ask properly.",
      by: "Joao Pires",
      section: "Repairs",
      issue: 14,
      art: "stack",
      tags: ["bench", "depot", "furniture", "reuse"],
      body: [
        { p: "When a street is dug up, its furniture goes to the yard. Benches are stacked six high, bollards lie in rows like asparagus, and there is a shed just for clocks." },
        { p: "In theory it all goes back. In practice the new street gets new furniture and the old waits. The yard’s keeper, Marit, has benches that have been waiting since 1996. She turns them twice a year so they rot evenly." },
        { p: "Here is what almost nobody knows: any school, club or street association can have one. You write a letter that says where it will stand and who will oil it. Marit reads the letters herself. She has turned down only one, from a hotel." },
        { p: "Last year 26 benches left the yard. She drives them out on Fridays and stays until somebody has sat down." },
      ],
    },
    {
      id: "last-fountain",
      title: "The last fountain on Orchard Road",
      standfirst: "There were nine places to drink for free between the station and the river. We walked it with a full bottle, and then with an empty one.",
      by: "Mei Sorensen",
      section: "Objects",
      issue: 13,
      art: "fountain",
      tags: ["water", "drinking", "tap", "thirst", "heat"],
      body: [
        { p: "It is two and a half kilometres from the station to the river. In 1925 you could drink nine times on the way without paying anyone. Now you can do it once, outside the library, if you know that you have to lean on the button with your whole forearm." },
        { p: "The other eight went for ordinary reasons. Two were in the way of a bus lane. One froze. Four were turned off for a week in 1986, to check a valve, and the week has not ended. The last was given to a museum, where a sign asks you not to touch it." },
        { h: "What a fountain costs" },
        { p: "The library’s fountain uses about as much water in a year as four households. It is flushed on Mondays and tested every quarter, which takes one person forty minutes. The librarians added a hook for bags and a low bowl for dogs, and neither of them asked permission." },
        { p: "On the warmest day of last July we counted 611 people drinking between ten and six. Not one of them looked at the fountain. They looked relieved." },
        { p: "Since this was first printed, the water company has turned one of the four back on. The valve was fine." },
      ],
    },
    {
      id: "double-lines",
      title: "She paints the lines you park on",
      standfirst: "Forty kilometres of road marking a year, at walking pace, mostly in the dark.",
      by: "Kwabena Lund",
      section: "Repairs",
      issue: 13,
      art: "lines",
      tags: ["road", "yellow", "parking", "night", "work"],
      body: [
        { p: "Oluwaseun Brandt walks backwards for a living. In front of her is a machine the size of a pram, with a kettle of melted plastic at 190 degrees. Behind her, which is to say ahead, is a street that has been emptied of cars by a week of letters and one tow truck." },
        { p: "A double line is two passes. The gap between them has to be as wide as a line, and she judges it by eye. “You look at where you’ve been,” she says. “If you look at where you’re going, it wanders.”" },
        { p: "It is dry in four minutes and lasts about six years. She knows which of her lines are due, the way you know the birthdays in your family. On Fuller Street there is a curve round a plane tree that is not in any drawing. The tree was in the way and she was not going to argue with it." },
        { p: "At five in the morning she takes the cones away, last one first. By eight there is a car on it." },
      ],
    },
  ],
  plans: [
    { id: "print", name: "Print and digital", includes: "Four issues on heavy paper, about 96 pages each, and every issue as a file", price: 52, per: "a year", print: true, terms: "You pay from the email. We write a month before it renews, and one reply stops it.", then: "Issue 14 goes into an envelope the day it is paid." },
    { id: "digital", name: "Digital", includes: "Every issue as a file on the day it comes out, and all the old ones", price: 24, per: "a year", print: false, terms: "You pay from the email. We write a month before it renews, and one reply stops it.", then: "Once it is paid, issue 14 and all the old ones are yours." },
    { id: "single", name: "Only this issue", includes: "Issue 14 on paper, no subscription", price: 15, per: "once", print: true, terms: "You pay from the email.", then: "It goes into an envelope the day it is paid." },
  ],
  postage: [
    { id: "eu", name: "European Union", price: 0 },
    { id: "uk", name: "United Kingdom, Norway, Switzerland", price: 12 },
    { id: "world", name: "Everywhere else", price: 24 },
  ],
  why: "Everything on this site is free to read, and there are no adverts on it. 3,900 subscribers pay for that. Five of us make the magazine, and everyone who writes for it is paid.",
  email: "desk@handrail.example",
  imprint: "Printed in black and one other colour by Drukarnia Most, on paper that was a magazine before.",
};
