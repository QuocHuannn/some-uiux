"use client";
import { timed, type Script, type Show } from "@/components/ui/some-uiux/blocks/templates/podcast/podcast";

/* A made-up show by one person. The tricks are the well-known ones of the trade. */
const L = "lio";
const EPISODES: Script[] = [
  {
    id: "wings",
    number: 4,
    noise: "fhfhFHFHFHfh",
    heard: "Something flapping up and away",
    title: "A pigeon leaves a roof, in a film with no pigeon",
    day: "2027-04-28",
    colour: 4,
    about: "The bird was drawn later. The sound had to be there first, so that somebody knew when to look up.",
    answer: "A pair of leather gloves, held by the fingers and flapped.",
    parts: [
      { title: "What you hear", lines: [["~", "fhfhFHFHFHfh"], [L, "A pigeon, leaving in a hurry. You can see it, can’t you?"], [L, "There’s no pigeon. On the day there was a stick with a tennis ball on the end."]] },
      { title: "What I tried", lines: [[L, "A newspaper is too dry. It sounds like somebody reading angrily."], [L, "A feather duster doesn’t sound like anything. I was very disappointed in the feather duster."], [L, "An umbrella is close, but that’s a swan."]] },
      { title: "What it was", answer: true, lines: [[L, "Leather gloves. Hold both by the fingertips and shake them, thumbs loose."], ["~", "fhFHFHfh"], [L, "Small gloves are a pigeon. My uncle’s work gloves are an eagle."]] },
    ],
  },
  {
    id: "snow",
    number: 3,
    noise: "hrmp. hrmp. hrmp",
    heard: "Slow steps that squeak a little",
    title: "Eleven steps across a frozen lake",
    day: "2027-03-31",
    colour: 3,
    about: "Real snow, recorded in real snow, sounds like a microphone in the wind. This was made in July.",
    answer: "Cornflour in a leather bag, squeezed once for each step.",
    parts: [
      { title: "What you hear", lines: [["~", "hrmp. hrmp. hrmp"], [L, "She’s alone, it’s very cold, and she’s carrying something heavy. All of that is in the feet."]] },
      { title: "What I tried", lines: [[L, "Salt is too sharp. Salt is gravel."], [L, "Sugar gave me ants."], [L, "And I recorded real snow once. You hear the wind, and my nose."]] },
      { title: "What it was", answer: true, lines: [[L, "Cornflour, a kilo of it, in an old leather bag. You squeeze it slowly and it squeaks, exactly like cold snow."], ["~", "hrmp"], [L, "The heavier she is, the slower you squeeze. For a child I use half the bag."]] },
    ],
  },
  {
    id: "horse",
    number: 2,
    noise: "KLOP. klop, klopklop",
    heard: "Hooves on stone, then turning a corner",
    title: "A horse that was afraid of the actor",
    day: "2027-02-24",
    colour: 2,
    about: "The horse in the picture stands still for the whole scene. You would never know.",
    answer: "Two halves of a coconut, stuffed with a sock.",
    parts: [
      { title: "What you hear", lines: [["~", "KLOP. klop, klopklop"], [L, "A tired horse on a stone street. It slows down, and it turns left."], [L, "In the picture it’s standing perfectly still, looking at the actor. It didn’t like him."]] },
      { title: "Yes, that", lines: [[L, "You already know what it was. Everybody knows. That’s the trouble with this one."], [L, "So here’s the part people don’t know."]] },
      { title: "What it was", answer: true, lines: [[L, "Two halves of a coconut. But empty ones sound like a comedy."], ["~", "klop. klop"], [L, "Put a sock inside each half and the comedy goes away. On sand, for a field. On a paving stone, for a town."]] },
    ],
  },
  {
    id: "bones",
    number: 1,
    noise: "KRRKk. krk",
    heard: "One bad crack, and a small one after it",
    title: "A broken arm, take fourteen",
    day: "2027-01-27",
    colour: 5,
    about: "Nobody was hurt. A soup was delayed.",
    answer: "Celery, twisted and snapped close to the microphone.",
    parts: [
      { title: "What you hear", lines: [["~", "KRRKk. krk"], [L, "I’m sorry. That’s how the show starts. Hello, I’m Lio, I make sounds for films."]] },
      { title: "What I tried", lines: [[L, "Dry sticks are too clean. A stick has nothing wet in it, and an arm does."], [L, "Dry pasta is a finger. Remember that for later."]] },
      { title: "What it was", answer: true, lines: [[L, "Celery. Cold, from the fridge, a whole bunch. You twist it first and then you snap it."], ["~", "KRRK"], [L, "It took fourteen bunches. The soup was good."]] },
    ],
  },
];

export const CELERY: Show = {
  name: "Celery Is Bones",
  question: "Spell a sound from a film, or a word I said",
  tagline: "Lio Ferrante makes sounds for films with things from the kitchen. You hear one, you guess, and then you hear what it was.",
  rhythm: "The last Wednesday of the month",
  locale: "en-CA",
  hosts: [{ id: "lio", name: "Lio Ferrante", trade: "Makes sounds for films", about: "Has walked for a hundred and forty actors. Owns nine pairs of shoes that aren’t for walking in and one that is.", plays: "wood", note: 300 }],
  made: "Made in a garage in Hamilton, between the trains. If you hear a train, it’s a train.",
  episodes: EPISODES.map(timed),
  examples: ["krrk", "klop. klop", "fffhfh", "snow", "gloves"],
  feed: "https://celeryisbones.example/rss",
  email: "lio@celeryisbones.example",
  soundNote: "This demo has no recordings. Instead every word is a note on wood, and the sounds are made from their letters.",
  send: { title: "How would you do it?", text: "Spell a sound you can’t work out, or one you’ve made with something from a drawer. The good ones become an episode." },
  support: {
    title: "Buy the celery",
    text: "The show costs me vegetables, a train to the archive now and then, and the place where the recordings live.",
    currency: "CAD",
    amounts: [
      { amount: 400, does: "One bunch of celery, and the soup" },
      { amount: 1500, does: "A pair of somebody’s old gloves" },
      { amount: 5000, does: "Shoes, second-hand, for one actor" },
    ],
    max: 100000,
    thanks: "I don’t read out names. Spell a sound instead and I’ll make it, properly, at the end of the next one.",
    cardHint: "This is a demo and no card is charged. 4242 4242 4242 4242 works, and 4000 0000 0000 0002 is refused.",
  },
};
