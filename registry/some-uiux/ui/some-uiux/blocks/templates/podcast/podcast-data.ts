"use client";
/** @registry part-of="template-podcast" */
/* A made-up show. The causes are the ordinary ones a plumber or an electrician would name; the people and places are not real. */
import { timed, type Script, type Show } from "./podcast-utils";

const W = "wen";
const D = "dele";

const EPISODES: Script[] = [
  {
    id: "hum",
    number: 8,
    noise: "mmmmMMMMMMmmmm",
    heard: "A low hum that swells and sinks",
    title: "Sixth floor, 3:40 in the morning",
    day: "2027-05-07",
    colour: 1,
    about: "Halina hears it only in bed, and only with her head on the pillow. Her sister slept there for a week and heard nothing.",
    answer: "The air pump of a neighbour’s fish tank, touching the wall.",
    parts: [
      {
        title: "The noise",
        lines: [
          ["~", "mmmmMMMMMMmmmm"],
          [W, "That’s from Halina, on the sixth floor, at twenty to four in the morning."],
          [D, "She recorded it by pushing her phone under the pillow."],
          [W, "And when she sits up, it’s gone."],
        ],
      },
      {
        title: "Two guesses",
        lines: [
          [D, "Boiler. It’s always a boiler."],
          [W, "You say that every time, and it has been a boiler once."],
          [D, "Once is not never."],
          [W, "Listen to the note, though. That’s a G, and it’s a little bit sharp."],
          [D, "Why does that matter?"],
          [W, "Because the mains in her country hums exactly there. Anything with a small motor and a plug sings that note."],
        ],
      },
      {
        title: "The pillow",
        lines: [
          [D, "So it’s plugged in. But then why only the pillow?"],
          [W, "The bed stands against the wall. The wall shakes, the bed shakes, and her pillow is the end of the line."],
          [D, "Then she isn’t hearing it. She’s feeling it."],
          [W, "I asked her to put a glass against the wall, low down, and then higher up."],
          [D, "And low down was louder?"],
          [W, "Low down, on the left, about the height of a table."],
        ],
      },
      {
        title: "What it was",
        answer: true,
        lines: [
          [W, "She rang next door. He keeps fish."],
          [D, "No."],
          [W, "The air pump for the tank stood on the shelf, and it touched the wall with one corner."],
          [D, "One corner!"],
          [W, "He folded a tea towel and put it underneath. She has slept every night since, and she knows the names of the fish."],
          ["~", "mm"],
        ],
      },
    ],
  },
  {
    id: "tick",
    number: 7,
    noise: "tk. tk. tk, tktk. tk",
    heard: "Dry ticks that slow down and never quite stop",
    title: "Hallway, just after the heating goes off",
    day: "2027-04-23",
    colour: 3,
    about: "It starts at ten, when the house goes quiet, and gets slower for an hour. Rafi’s children have given it a name, and the name is Colin.",
    answer: "A hot copper pipe, cooling down and creeping through a notch in a joist.",
    parts: [
      {
        title: "The noise",
        lines: [
          ["~", "tk. tk. tk, tktk. tk"],
          [D, "This is Rafi’s hallway at five past ten."],
          [W, "It sounds like somebody walking in very small shoes."],
          [D, "His children call it Colin."],
        ],
      },
      {
        title: "Colin’s timetable",
        lines: [
          [W, "Does Colin come every night?"],
          [D, "Every night in winter. Never in summer. And always just after ten."],
          [W, "What happens at ten?"],
          [D, "The heating goes off."],
          [W, "Ah. So this one is for you."],
          [D, "I have waited three episodes for this."],
        ],
      },
      {
        title: "A test with a towel",
        lines: [
          [D, "I asked him to lift the carpet and put his hand on the floorboards while it ticks."],
          [W, "And he felt it?"],
          [D, "Under one board, by the stairs. Each tick was a small push."],
          [W, "And it gets slower, because whatever it is, it’s running out of something."],
          [D, "It’s running out of heat."],
        ],
      },
      {
        title: "What it was",
        answer: true,
        lines: [
          [D, "A copper pipe grows when it’s hot. Not much, a few millimetres on a long run."],
          [W, "And then it shrinks again."],
          [D, "It shrinks through a notch somebody cut too tight in nineteen eighty something. It sticks, and it slips. Sticks, and slips."],
          ["~", "tk. tk"],
          [D, "He slid a strip of felt in beside the pipe."],
          [W, "And Colin?"],
          [D, "The children were furious."],
        ],
      },
    ],
  },
  {
    id: "thud",
    number: 6,
    noise: "BDUNK. . bdunk",
    heard: "One heavy thud, then a smaller one behind the wall",
    title: "Kitchen wall, whenever the washing is on",
    day: "2027-04-09",
    colour: 2,
    about: "Oona’s dog barks at the same place on the kitchen wall four times in every wash. The dog is right.",
    answer: "Water hammer: the machine’s valve snaps shut and the moving water hits it.",
    parts: [
      {
        title: "The noise",
        lines: [
          ["~", "BDUNK. . bdunk"],
          [W, "That’s a door. Somebody is slamming a door inside a wall."],
          [D, "There’s no door. There’s a dog, and the dog is very unhappy."],
        ],
      },
      {
        title: "The dog keeps count",
        lines: [
          [W, "Oona says it happens four times in every wash."],
          [D, "At the start, and then before each rinse?"],
          [W, "How did you know that?"],
          [D, "Because that’s when the machine stops taking in water."],
          [W, "It stops. You said stops, not starts."],
          [D, "Stops. That’s the whole episode, that word."],
        ],
      },
      {
        title: "Do it without the machine",
        lines: [
          [D, "I asked her to open the kitchen tap all the way, and shut it as fast as she could."],
          ["~", "bdunk"],
          [W, "There it goes again!"],
          [D, "And then to shut it slowly."],
          [W, "And nothing."],
          [D, "And nothing. The dog looked at her as if she’d fixed the moon."],
        ],
      },
      {
        title: "What it was",
        answer: true,
        lines: [
          [D, "Water is heavy. When it’s moving down a pipe and a valve snaps shut, it has to stop at once, and it doesn’t want to."],
          [W, "So it hits the valve."],
          [D, "It hits the valve and the pipe jumps. Plumbers call it water hammer. Hers had lost a clip, so it jumped into the wall."],
          [W, "One clip."],
          [D, "Two, to be safe. The dog now sleeps against that wall."],
        ],
      },
    ],
  },
  {
    id: "chirp",
    number: 5,
    noise: "Piip.. . .. . piip",
    heard: "A very short, very high chirp, and a long wait",
    title: "Somewhere upstairs, only at night",
    day: "2027-03-26",
    colour: 5,
    about: "Teo spent two weeks looking for a cricket. He bought a book about crickets.",
    answer: "A forgotten smoke alarm in a box, with a battery that only gives up when it’s cold.",
    parts: [
      {
        title: "The noise",
        lines: [
          ["~", "Piip.. . .. . piip"],
          [W, "Lovely. Very high, very clean. And then you wait."],
          [D, "How long do you wait?"],
          [W, "Forty seconds. He timed it. For two weeks."],
        ],
      },
      {
        title: "The cricket theory",
        lines: [
          [W, "Teo is certain it’s a cricket."],
          [D, "Does a cricket keep forty seconds?"],
          [W, "That’s what the book said. No."],
          [D, "He bought a book?"],
          [W, "He bought a book. It’s a good book. It’s not a cricket."],
        ],
      },
      {
        title: "Why at night",
        lines: [
          [D, "It never happens in the daytime. What’s different at four in the morning?"],
          [W, "It’s quiet."],
          [D, "It’s cold. The house is at its coldest just before the sun comes up."],
          [W, "So something up there doesn’t like the cold."],
          [D, "I don’t like the cold either, but I don’t say so every forty seconds."],
        ],
      },
      {
        title: "What it was",
        answer: true,
        lines: [
          [D, "It was a smoke alarm. In a box, in the loft, from the last house."],
          [W, "With a battery that was nearly flat."],
          [D, "A tired battery gets worse in the cold. At night it drops just low enough and the alarm complains. The sun comes up, it warms up, and it stops."],
          [W, "So check yours, the ones on the ceiling as well. One chirp and a long wait is the battery, or an alarm that’s too old."],
          [D, "And loud beeps that don’t stop mean get out, and stay out. Don’t send us that one."],
        ],
      },
    ],
  },
  {
    id: "foghorn",
    number: 4,
    noise: "ooOOOOOOwwww",
    heard: "A foghorn that starts loud and sinks away",
    title: "Third floor, two hundred miles from the sea",
    day: "2027-03-12",
    colour: 4,
    about: "The whole staircase hears it, six or seven times a day. There’s a meeting about it, and there are minutes of the meeting.",
    answer: "A worn rubber washer in one toilet’s filling valve, trembling in the water.",
    parts: [
      {
        title: "The noise",
        lines: [
          ["~", "ooOOOOOOwwww"],
          [D, "Ship."],
          [W, "Two hundred miles from the sea?"],
          [D, "Lost ship."],
        ],
      },
      {
        title: "The minutes of the meeting",
        lines: [
          [W, "Eleven flats, one staircase. Mister Abara wrote down every single time."],
          [D, "Oh, I like Mister Abara."],
          [W, "Seven in the morning. Quarter past seven. Then nothing until six. Then ten, half past ten, eleven."],
          [D, "Read me those again."],
          [W, "Seven, quarter past seven, six, ten, half past ten, eleven."],
          [D, "That isn’t a ship’s timetable. That’s when people get up, and when people go to bed."],
        ],
      },
      {
        title: "Everybody turn off a tap",
        lines: [
          [D, "So they went down the stairs, one flat at a time, and turned the water to the bathroom off."],
          [W, "And flushed."],
          [D, "And flushed. Eleven toilets. Mister Abara stood on the landing with his notebook."],
          ["~", "ooOOOO"],
          [W, "And at flat seven it stopped in the middle."],
        ],
      },
      {
        title: "What it was",
        answer: true,
        lines: [
          [D, "When the tank fills, water squeezes past a small rubber washer. If the rubber is old it flaps, like your lips on a trumpet."],
          [W, "And the pipe is the trumpet."],
          [D, "The pipe is the trumpet, and it goes through eleven flats."],
          [W, "What did it cost?"],
          [D, "Less than the coffee at the meeting. Which is also in the minutes."],
        ],
      },
    ],
  },
  {
    id: "whistle",
    number: 3,
    noise: "eeeeEEEEEeeee",
    heard: "A thin whistle that climbs and falls",
    title: "Bedroom, when the wind is in the west",
    day: "2027-02-26",
    colour: 6,
    about: "Priit thought it was the baby. The baby thought it was the baby, too.",
    answer: "Wind across a gap in the window seal, like blowing over a bottle.",
    parts: [
      {
        title: "The noise",
        lines: [
          ["~", "eeeeEEEEEeeee"],
          [W, "That one hurts."],
          [D, "It woke the baby, and then you couldn’t tell which was which."],
        ],
      },
      {
        title: "A flag on a balcony",
        lines: [
          [D, "It isn’t every windy night. That’s what’s annoying Priit."],
          [W, "Which nights is it?"],
          [D, "There’s a flag on the balcony across the road. He says it only whistles when the flag points at the church."],
          [W, "So the wind has to come from one side."],
        ],
      },
      {
        title: "Tape",
        lines: [
          [W, "I told him to buy the cheap paper tape that painters use."],
          [D, "And tape up the window?"],
          [W, "One side at a time. Left, wait for the wind. Right, wait for the wind."],
          [D, "How long did that take?"],
          [W, "Nine days. It was a very calm March."],
        ],
      },
      {
        title: "What it was",
        answer: true,
        lines: [
          [W, "Top right corner. The rubber seal had shrunk, and there was a gap the width of a coin."],
          [D, "And that whistles?"],
          [W, "Blow across the top of a bottle. The air can’t decide whether to go in or past, so it does both, a thousand times a second."],
          [D, "New seal?"],
          [W, "New seal. And now it’s only the baby."],
        ],
      },
    ],
  },
  {
    id: "glug",
    number: 2,
    noise: "glugluGLUGlug",
    heard: "Deep swallowing from a sink nobody is using",
    title: "Kitchen sink, while the bath is emptying",
    day: "2027-02-12",
    colour: 3,
    about: "Nobody is in the kitchen. The kitchen sink is having a drink.",
    answer: "A bird’s nest on the vent pipe, so the drain breathes in through the sink.",
    parts: [
      {
        title: "The noise",
        lines: [
          ["~", "glugluGLUGlug"],
          [D, "Somebody’s thirsty."],
          [W, "It’s the sink. And it’s empty, and it’s dry."],
        ],
      },
      {
        title: "Upstairs, downstairs",
        lines: [
          [W, "Femke pulls the plug in the bath upstairs, and the sink downstairs starts to swallow."],
          [D, "Does it smell?"],
          [W, "Afterwards, yes. A little."],
          [D, "Then it’s swallowing its own water. That bend under the sink is meant to stay full."],
          [W, "Meant to?"],
          [D, "That’s the only thing between you and the drain."],
        ],
      },
      {
        title: "A drain has to breathe",
        lines: [
          [D, "When a bath goes down a pipe it pushes air in front, and pulls air behind."],
          [W, "And where does the air come from?"],
          [D, "From a pipe on the roof, open at the top. If that one’s shut, it takes the next one."],
          [W, "The sink."],
        ],
      },
      {
        title: "What it was",
        answer: true,
        lines: [
          [W, "Femke’s brother went up with a ladder and a torch."],
          [D, "And?"],
          [W, "Two jackdaws had built a nest in the pipe. A really good one."],
          [D, "What did they do?"],
          [W, "They waited until the young ones had gone, and then they put a cage on it. For six weeks they had baths very slowly."],
        ],
      },
    ],
  },
  {
    id: "buzz",
    number: 1,
    noise: "zzzZZZZzz. zzz",
    heard: "A thin electric buzz that comes and goes",
    title: "Dining room, only at dinner parties",
    day: "2027-01-29",
    colour: 2,
    about: "It never happens when Marguerite is alone. She’d begun to take it personally.",
    answer: "New LED bulbs on an old dimmer, turned down low for guests.",
    parts: [
      {
        title: "The noise",
        lines: [
          ["~", "zzzZZZZzz. zzz"],
          [W, "Hello. This is the first one. I’m Wen, I tune pianos."],
          [D, "I’m Dele, I mend boilers. That was not a boiler."],
          [W, "That was Marguerite’s dining room."],
        ],
      },
      {
        title: "Only with guests",
        lines: [
          [W, "It only happens when people come to dinner."],
          [D, "It’s the guests."],
          [W, "One of the guests is a doctor, and he said it was her ears."],
          [D, "What does she do differently when people come?"],
          [W, "Candles. Music. Nice plates."],
          [D, "And the big light?"],
          [W, "Oh. She turns it down."],
        ],
      },
      {
        title: "What it was",
        answer: true,
        lines: [
          [D, "Turned down is the word. She has an old dimmer in the wall and new bulbs in the lamp."],
          [W, "And they don’t like each other."],
          [D, "The dimmer chops the electricity into slices. The old bulbs didn’t mind. The new ones buzz."],
          ["~", "zzz"],
          [W, "Can she have her candlelight back?"],
          [D, "With a dimmer that’s made for those bulbs, and bulbs that say they can be dimmed. Let an electrician swap it. And invite the doctor."],
        ],
      },
    ],
  },
];

export const THERE_IT_GOES: Show = {
  name: "There It Goes Again",
  question: "Spell the noise you hear, or a word we said",
  tagline: "A piano tuner and a boiler engineer find out what’s making the noise in your house. One noise at a time, and each is over before the kettle boils.",
  rhythm: "Every other Friday",
  locale: "en-GB",
  hosts: [
    { id: "wen", name: "Wen Achterberg", trade: "Tunes pianos", about: "Has tuned four thousand pianos and can tell you what note your fridge is. Doesn’t own a piano.", plays: "piano", note: 400 },
    { id: "dele", name: "Dele Pike", trade: "Mends boilers", about: "Thirty-one years of being let into other people’s cupboards. Says it’s the boiler. It has been the boiler once.", plays: "wood", note: 200 },
  ],
  made: "Recorded in Dele’s airing cupboard, because the towels are good for the sound. No adverts: nobody makes anything we could honestly advertise.",
  episodes: EPISODES.map(timed),
  examples: ["mmmm", "tk. tk. tk", "eeeee", "boiler", "towel"],
  feed: "https://thereitgoes.example/feed.xml",
  email: "noise@thereitgoes.example",
  soundNote: "This demo has no recordings. Instead every word is a note: Wen’s on a piano, Dele’s lower, on wood. The noises are made from their letters.",
  send: { title: "What’s yours?", text: "Spell it the way it sounds. If we take it on, we’ll write to you before anybody hears about it, and we’ll never say your street." },
  support: {
    title: "Keep it going",
    text: "The hosts work for nothing. The money goes on trains to other people’s houses, on keeping the recordings online, and on felt.",
    currency: "GBP",
    amounts: [
      { amount: 300, does: "Keeps every episode online for a week" },
      { amount: 800, does: "A roll of felt, and most of a clip" },
      { amount: 2400, does: "One of us on a train to a noise" },
    ],
    max: 50000,
    thanks: "We don’t read out names at the end. We play noises. Spell yours and it goes in the next one.",
    cardHint: "This is a demo and no card is charged. 4242 4242 4242 4242 works, and 4000 0000 0000 0002 is refused.",
  },
};
