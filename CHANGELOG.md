# Changelog

Every release of some-uiux, newest first.

## 1.15.3 (2027-01-02) - Counting prompts

No new items, and nothing you see changes.

### Changed

- **Prompts copied without an account** are counted the way install commands are: a daily total for each item, with no name, cookie or address. A browser that sends Global Privacy Control is not counted. The [privacy page](/privacy) says so.

## 1.15.2 (2027-01-02) - Prompts for everybody

No new items.

### Changed

- **Prompts need no account** any more: on an item, a template, a flow, a style kit, in the search and for everything you saved. Commands never did. Reading and copying the code on the site still takes a free account; the same files are open on GitHub.

### Fixed

- **Data Table**: the checkboxes stand in the middle of their row.
- **Back Office**: the table on its Consignments page is the same card as the others, with their corners and their fill in dark.

## 1.15.1 (2027-01-02) - Small things, put straight

No new items. What was left over from the walk through 1.15.0.

### Changed

- **Date Picker** and **Popover** pages open with the calendar and the panel in sight. **Skeleton** and **Dot Matrix Loader** keep loading until you press the switch. **Event Calendar** opens in the morning.
- **Search** starts with six parts everybody needs, each with its picture.
- **Library pictures** are no longer cut at the side, and the filter bar stands still when you save something or choose a filter.

### Fixed

- **Tool Call Card**: the letter of a tool without a logo stands in line with its name. The same letter is fixed in every item that shows a tool.

## 1.15.0 (2027-01-02) - Easier to use

You can now see a part at its real size, copy its command without an account, and go straight from its name to its examples, props and files. Search finds it even with a typing error in it.

### The site

- **See all of it before you take it** `goal-rings` `gift-unwrap` `date-picker` `weather-card`
  Every demo runs [at its real size](/docs/data-table), with no column cut off. The command and the prompt stand above it, beside the name.
- **Find a part by its picture** `form-field` `price-estimate` `kpi-drilldown` `dialog`
  The library is [an even grid](/docs/group/forms): one picture, the name and a sentence for each part.
- **Try a whole site on the first page** `template-restaurant`
  Say what you are building and [use that site in its frame](/), then take it home with one command.

### Changed

- **No surprises at the copy button**: commands are free and come first when you are signed out. What needs a free account says so before you press it.
- **Props are one click away**: a row under the name leads to examples, props and files, and stays in sight.
- **Save and Saved**: plain words again for the list you keep, now with pictures.
- **Search** forgives typing errors and knows more everyday words: modal finds Dialog.
- **Get started** has a command of its own for a project you already have.
- **Live demos** answer the first click.

### Fixed

- **Data Table**: the checkbox that selects all rows stands in line with the ones below it.
- **Phone width** on template pages showed a narrow strip instead of the site.

## 1.14.0 (2027-01-01) - The stage: a new site for the kit

Every thing in the kit now stands on a ground of its own colour, and the site around it has none. No new items; one small fix to `combobox`, at the end of this list.

### The site

- **One library** `zipper-reveal` `goo-share` `cross-stitch` `weather-card` `bookshelf` `sunburst`
  Components, blocks and flows are [in one place](/docs/gallery), on a wall you can narrow down or read as a list of names.
- **The thing comes first** `gift-unwrap`
  An item's page opens [with the thing itself, running](/docs/gift-unwrap), and the prompt, the command and the code beside it.
- **Your picks** `strike-checkbox` `ribbon-button` `light-dimmer` `mail-pocket`
  Press the plus on [anything you like](/docs/gallery), then copy one prompt or one command for all of it.
- **Whole sites, running** `template-sea-bath`
  A template opens [as the whole site](/docs/template-sea-bath), in a window you can use and switch to a phone's width.

### Changed

- **Finding things**: the search knows everyday words such as navbar, snackbar and datepicker. Filters for movement and ten colours, a list of names, and themes to try on the wall. Every category says in a sentence what is in it.
- **Installing**: the prompt and the command follow the example you look at, for the thirteen pages that show several items.
- **Saved is now Your picks**: the list you had is still there.
- **Speed**: pages load a fifth of the styles and up to a third less script than before.
- **Paper**: documentation pages print whole.
- **Signing in** with GitHub or Google brings you back to the place you left.
- **Old addresses** all still work.

### Fixed

- **Combobox** with tags: the arrow stays on the row of the input instead of dropping to a line of its own, and the initials in a small `tag` are no longer cut.

## 1.13.1 (2027-01-01) - Headlines, planners and paper, put right

No new items. Small faults that were left in items you may already use, and a printer's view of everything that draws on a canvas.

### Fixed

- **Install commands**: the pages of `chart` and `floating-dock` handed out the command of a related item (`chart-morph`, `media-dock`). They now install what the page shows.
- **On paper**: canvas and WebGL items print as they look on screen, with no blank or black boxes and nothing squeezed or cut at the paper's edge. `data-grid` prints all its rows, up to 500, instead of blank pages. `veil-reveal`, `zipper-reveal` and `spoiler-dust` no longer show on paper what they hide on screen. Charts wider than the paper are fitted to it. Lights that run along a border no longer spill over the text: `shine-border`, `chat-composer`, `assistant-edge-glow`, `redacted-text`, `wave-reveal` and `glass-card`.
- **Headlines drawn on a canvas** (`light-curtain-text`, `signal-headline`, `waterline-headline`, `prowling-letters`): in Safari, letters no longer overlap when capitals turn one letter into two, as ß into SS. In Firefox they keep their exact size, also in a line with an emoji. Painted letters stand where the text stands, to a fraction of a pixel in nearly every case.
- **Tight headlines**: `waterline-headline`, `signal-headline` and `light-curtain-text` no longer cut the marks above capitals, as in Ấ and Ễ, or the foot of a g.
- **Light Curtain Text**: when the new words need more lines, the content below makes room smoothly before the light gets there.
- **Ring Planner**: the binder grows smoothly when you turn to a longer day, and no page is cut on the way. On right-to-left pages it is bound on the right and turns the other way.
- **Fogged Pane**: stays sharp when the window moves to a screen of another density.
- **Email Input**: the hint, the error and the confirmation stand in line with those of Form Field.
- **Firefox**: the pages of `ring-planner`, `energy-flow` and `event-schedule` no longer draw themselves twice on load, because times and zones are written the same way by every browser.

## 1.13.0 (2027-01-01) - A heron behind the headline, and six more things to touch

Seven new items. Each one has a cause for its motion, works by keyboard, keeps still when motion is unwanted, and needs no new package.

### Added

- **Prowling Letters** `prowling-letters`
  A headline cut out of paper, with a heron behind it that follows the pointer, looks through the gaps and strikes a letter, which rocks and pushes its neighbours. Any text in your own font, and it stays a real heading.
- **Gift Unwrap** `gift-unwrap`
  A wrapped present that holds your content. Pull the ribbon, the bow slips undone, the lid comes off and the content rises out.
- **Cross Stitch** `cross-stitch`
  A picture sewn in thread on linen. The pointer is the needle, and it takes your own pattern, a drawing from Pixel Editor, or a name.
- **Goo Share** `goo-share`
  Shares of a total as glowing drops that cling together. Pull one free, stretch it like honey, and watch mass run from one to the next when the numbers change.
- **Light Curtain Text** `light-curtain-text`
  A headline of fine slats that turn as light passes through them, and close on the new words.
- **Strike Checkbox** `strike-checkbox`
  A checkbox ticked by pen. The tick runs on and crosses out the label, along every line.
- **Pixel Shove** `pixel-shove`
  A photo you can push about in blocks. They spring home when you let go, or rest in a shoved pose.

### Fixed

- **Right-to-left pages**: `animated-number`, `number-ticker`, `live-metrics` and `money-input` keep their digits in order.

## 1.12.0 (2027-01-01) - Things that move like things: cloth, water, light and paper

Thirty-five new items and a template, nearly all about motion that means something: a zip that opens your launch, a rubber band that holds a day, a number whose shadow is its forecast. All of them work by keyboard, keep still when motion is unwanted, and need no new package. Six items you may already use move better too.

### Added

Cloth, paper and glass

- **Zipper Reveal** `zipper-reveal`
  Two halves of cloth zipped over your content. Pull the slider and the teeth part while the cloth folds back.
- **Veil Reveal** `veil-reveal`
  A satin cloth draped over a card. Pull it off, throw it, or lay it back with a button.
- **Lanyard Badge** `lanyard-badge`
  An event or visitor badge on a woven strap. Drag it, flick it into a spin, or tap it to see the back.
- **Ring Planner** `ring-planner`
  A day planner in a ring binder. The leaf bends over the rings as you turn the day, and you write, tick and move entries on the paper.
- **Receipt Printer** `receipt-printer`
  A pay button that prints the receipt line by line. Pull it to tear it off, then copy, print or download it.
- **Ribbon Button** `ribbon-button`
  A last step tied up with a bow. Pull an end, or press, to finish; it ties itself again if the work fails.
- **Drafting Ruler** `drafting-ruler`
  A frosted ruler over any plan or photo. Slide it, turn it, and draw measured lines along its edge.
- **Fogged Pane** `fogged-pane`
  A misted window over a picture that you wipe with a fingertip. Drops run down and it mists over again.
- **Glass Ball Gallery** `glass-ball-gallery`
  A wall of pictures behind a glass ball that you roll, with a plain grid one button away.

Headlines, photos and light

- **Sundial Number** `sundial-number`
  A number standing in the light whose shadow is its forecast. Turn the shadow to look ahead.
- **Depth Photo** `depth-photo`
  An ordinary photo whose near parts slide past the far ones as you move, with room for a headline behind the subject.
- **Waterline Headline** `waterline-headline`
  A headline standing in water that bends the letters, ripples under the pointer and can rise as the page scrolls.
- **Signal Headline** `signal-headline`
  A headline that sharpens out of coarse blocks, and breaks up again where the pointer passes or when its words change.
- **Fit Headline** `fit-headline`
  A headline that fills its box from edge to edge at any width, on one line or several, and springs to its new height as you type.
- **Selection Glow** `selection-glow`
  Selected text catches fire, freezes over or catches the light, and stays readable.
- **Threaded Sentence** `threaded-sentence`
  A headline whose underlines run on as cords and draw the picture below. Point at a word and its part moves. Bring your own drawing.
- **Signed Footer** `signed-footer`
  The name of your site written by hand, in Latin letters with their accents, and the same ink runs to underline the link you point at.
- **Growth Field** `growth-field`
  A coral pattern that grows in from the corners, keeps clear of your words and then rests.

From one screen to the next

- **Page Portal** `page-portal`
  A card you fly through to the next page, with a sky, clouds, deep water or an endless hall in between. Works with the Next.js router; the code is in its third example.
- **Step Back** `step-back`
  Step away from the screen you are in until you see them all, then walk up to another. The screens stay live.
- **Surface Transition** `surface-transition`
  A card swaps its content through electronic paper, fire or an old picture tube, and can change its mind halfway.
- **Marble Tabs** `marble-tabs`
  Large tabs where a glass marble fills the letter o. Choose another word and it bounces across the letters into the new o, while the page takes on its colour strip by strip.
- **Notch Frame** `notch-frame`
  A card or hero whose outline flows around the logo, menu, button or status on its edge. Notches slide with their item, merge when they meet, and close when it leaves.
- **Scoop Card** `scoop-card`
  A round object rests in a scoop of the card's edge. Lift it or take it away and the edge springs closed.
- **Sticky Ease** `sticky-ease`
  Sticky elements that slow into their stop and leave it gently, with the browser's own scrolling untouched.

Small moments in real products

- **UI Sounds** `ui-sounds`
  Nine short interface sounds made in code, off until someone turns them on. An attribute gives buttons, switches, checkboxes and menus their sound, by mouse and by keyboard, and a small control sets them on, off or lower.
- **Type to Delete** `type-to-delete`
  Type a name to delete the thing; every right letter drops out of the name, and the card closes up to one line with an undo. Works with paste, accents and emoji.
- **Sentence Confirm** `sentence-confirm`
  A confirmation that erases its own question while you hold Delete, and writes it back when you let go. One short press works too, and a second one stops it.
- **Align Search** `align-search`
  Search results slide sideways until the letters you typed stand in one column.
- **Water Search** `water-search`
  A search field on a pool of words. Matches come up in clear drops.
- **Shared Line Stats** `shared-line-stats`
  A few figures that share one line. Point at a figure and the line bends into its chart; read along the line and every figure follows.
- **Stretch Number** `stretch-number`
  A number you pull to change. The digits widen, bend into the next value and strain past the limit. Any currency or unit, arrow keys, or type it.
- **Mood Slider** `mood-slider`
  Ask how it was with one face. Pull its smile until it fits.
- **Tool Leash** `tool-leash`
  An agent's tools on cords. Press one to cut it off, press again or undo to give it back; a list on a phone.
- **Day Loop** `day-loop`
  A day of stops held by one rubber band. Pull it over a stop to add it; the fuller the day the thinner the band, and one stop too many makes it snap.

A whole site

- **Sea Bath** `template-sea-bath`
  A template for a sauna on a harbour wall. The sea is the timetable: every session is a column as high as the tide will be then, and the headline and the stair beside it flood or drain to the one you choose. Then a pay button that prints the receipt, and a booking that can move with the tide or be given up. First-timers are kept out of deep water, and the water can be held still.

### Changed

- **Uploader** `uploader`: the whole card takes a drop. Each file held over it opens a seat, up to four, and flies into it. The upload starts on the drop. A drop with accepted and refused files calls `onChange` once instead of twice, and no longer reaches a drop zone around the card.
- **Token Stream** `token-stream`: new words rise on a soft wash that fades over four words, and the caret glides without moving the text. `trail={false}` turns the wash off, and `--su-tok-tint` sets its colour. Text that is there on the first render stands still, unless `streaming` is set. Long replies cost about half as much to draw.
- **Booking Card** `booking-card`: the chosen time travels from its slot to the footer, the summary and the booked screen. New `layout="guided"` asks for one choice at a time.
- **Setup Wizard** `setup-wizard`: steps slide in, and inline steps fold and open in one movement. A folded step leaves the page after about 0.4 seconds. New `keepMounted` keeps inline steps in the page, so fields keep their text.
- **Secret Field** `secret-field`: the key opens between its prefix and its last characters. "Copied" and load errors now show in the field. The mask is a few pixels narrower.
- **Error Pages** `error-pages`: a new `scene` prop, and `NotFoundTunnel`, a 404 whose zero you pull open to walk home.

### Fixed

- **Uploader** `uploader`: focus is no longer lost after Remove, Retry or Clear. A disabled uploader refuses dropped files.
- **Booking Card** `booking-card`: focus moves with each step. The booked screen keeps its details when the slot is no longer listed.
- **Secret Field** `secret-field`: in Safari, Hide no longer shows the key again after you click the key, and Copy works with a key that is fetched on request. Keys read in order on right-to-left pages.
- **Switch** `switch`: the track and its state show in forced-colours (high contrast) mode.
- **Stepper** `stepper`: the connecting lines are on the right side on right-to-left pages.
- **Provider Keys** `provider-keys`: a new key stands in the middle of its field.

## 1.11.0 (2026-12-26) - Items that hold up with real data, fifteen new ones, and style kits on the homepage

Most of this release went into the items you already have. They now behave with data that comes late, comes in part or changes under them, they show nothing you did not give them, and the server and the browser agree on every date. Fifteen new items cover everyday jobs: a log you can read while it runs, a tournament, a bill to split, a trip, a floor plan, a form of your own.

### Added

- **Log Viewer** `log-viewer`
  A live log that stays smooth with a hundred thousand lines: it follows the end until you scroll up, then counts what is new, with search, levels, terminal colours, and links and copies of a line or a range.
- **Tournament Bracket** `tournament-bracket`
  Single and double elimination for any number of teams, with byes, best-of scores and a live match. Point at a team to see its way through the rounds; a phone shows one round at a time.
- **Flashcards** `flashcards`
  A study deck with spaced repetition: turn a card, say how well you knew it, and every button tells you when you will see it again.
- **Split Bill** `split-bill`
  Who had what, who paid, and who owes whom, with tip and tax shared in proportion and every part adding up to the last cent.
- **Price History** `price-history`
  What a product has cost over time in several shops, whether today is a good price, said in words, and a target you drag or type to be told about.
- **API Playground** `api-playground`
  Try an endpoint inside your docs: fields built from its schema, the request as code while you type, and the answer with its status, time and body. The token stays out of the copied code unless asked.
- **Mind Map** `mind-map`
  Ideas that lay themselves out while you type: Enter for the next one, Tab for one below, drag to another branch, paste indented text to begin. On a phone it is an outline.
- **World Clock** `world-clock`
  Your cities on one line of time: drag across the day to see the hour everywhere at once, who is asleep, and when everybody is at work.
- **Travel Ticket** `travel-ticket`
  A boarding pass or train ticket that keeps up with its trip: gate changes, delays, times in both zones, a code that scans, a calendar entry and a print version.
- **Tear-off Calendar** `tear-off-calendar`
  A paper block on the wall: pull today's leaf and it tears, falls and shows tomorrow, with a line of your own for every day.
- **Event Schedule** `event-schedule`
  The programme of a conference or a festival by room and time, with a plan of your own that says in words where two sessions overlap.
- **Product Configurator** `product-configurator`
  Picture, price and delivery follow the choice. A combination that does not exist says why and offers the nearest one that does.
- **Floor Plan** `floor-plan`
  Rooms, desks or stands on several floors: find one by name, walk between them by keyboard, see what is free and book it.
- **Trip Itinerary** `trip-itinerary`
  A trip day by day in real lengths, across time zones: move an entry and see at once what no longer fits.
- **Form Builder** `form-builder`
  Ten kinds of question, "show if", a preview that works, JSON in and out, and the finished form as a component of its own.

### Changed

- **Sample data no longer mixes with yours**, in 64 items. An item shows its sample only while you give it none of its data. Pass any of it, and whatever is missing is left out, shown as a dash, or not worked out. When you reinstall, a section, name, price or button can disappear if it came from the sample: pass that prop to bring it back. Buttons whose result would have been invented, such as Run, Deliver, Message or Create issues, now need your handler. To avoid showing the sample while you load, pass an empty list. The props tables have a "Sample data" row that names the props that count. Three defaults changed with it: `seat-map` adds no booking fee unless you pass `fee`, `meeting-summary` shows your notes at once instead of playing a demo, and `prompt-cache` shows waits only with `firstToken`.
- **Numbers without a `locale`** in `animated-number`, `number-ticker`, `progress`, `share-bar`, `time-slots` are written in US English. They used to follow the visitor's browser, which the server cannot know.
- **Homepage**: say what you are building and see a finished style kit for it, with its colours, fonts, parts and prompt.

### Fixed

- **Data that comes late.** An item mounted before its data now looks and works like one mounted with it. 656 items were tried with data that comes late, comes in part, goes away and comes back; 110 of them had something wrong:
  - Blank, unmeasured or out of view: `agent-orchestrator`, `agent-tree`, `ai-whiteboard`, `button-group`, `card-index`, `category-bar`, `chart`, `clothesline`, `confusion-matrix`, `decision-matrix`, `eval-run`, `experiment-compare`, `funnel-flow`, `grouped-list`, `infinite-moodboard`, `item-carousel`, `map-view`, `metric-ticker`, `node-graph-editor`, `org-chart`, `prize-wheel`, `range-histogram-slider`, `revenue-explorer`, `sankey-chart`, `trace-waterfall`, `waterfall-chart`.
  - A default choice that was lost: `agent-globe`, `agent-run-pivot`, `agent-tasks`, `ai-setup-wizard`, `annotation-queue`, `comparison-table`, `cover-flow`, `credits-wallet`, `currency-swap`, `dataset-manager`, `donation-form`, `effort-control`, `eval-score`, `file-tree`, `fine-tune-job`, `glass-segmented`, `mrr-waterfall`, `offices-map`, `plan-comparison`, `pricing-card`, `pricing-plans`, `prompt-registry`, `prompt-studio`, `revision-history`, `sdk-quickstart`, `seat-map`, `segmented-control`, `semantic-zoom`, `storage-sweep`, `tree-view`, `window-chrome`.
  - Data kept from the first render: `ai-search-bar`, `code-review`, `control-center`, `enrich-column`, `expense-report`, `export-dialog`, `feature-flag-rollout`, `goal-tracker`, `hero-aurora`, `lead-scoring`, `message-edit`, `permission-matrix`, `release-readiness`, `seat-manager`, `settings-command`, `smart-form-fill`, `spend-limits`, `usage-billing`, `wallet-card`, `webhook-tester`.
  - A replay that never played: `agent-cli`, `agent-loop`, `agent-timeline`, `ai-workflow`, `line-replay`, `media-player`, `race-bar-chart`, `reasoning-tree`, `run-replay-stage`, `speculative-decoding`, `typewriter-terminal`.
  - A crash when a list came empty or got shorter: `agent-checkpoints`, `checkout`, `mixture-of-experts`, `model-arena`, `model-pricing-table`, `model-training`, `office-walkthrough`, `orbit-menu`, `page-header`, `pricing-calculator`, `radar-chart`, `table-query-builder`.
- **The same page on the server and in the browser.** Dates, times and numbers are now written the same on both sides, also in Safari and for visitors in another time zone or language. Before, React threw the server's HTML away in 48 of the examples and drew the page again.
- **Days stay the same day.** A plain day such as `2026-12-08` in `usage-meter` no longer moves to the day before west of London, `booking-card` with only `defaultTime` opens on the right day in its own zone, and `page-header` writes a `due` day such as `2026-09-30` as "Sep 30".
- **Leaving in the middle of something**, in 37 items:
  - **Event Calendar** `event-calendar`: scrolling the month with a finger on an event no longer moves that event at the next tap.
  - Nothing you did just before leaving is lost: `undo-toast`, `seat-manager` commit what was removed, and the invoice editor and the AI CMS save the last words typed.
  - The microphone is let go when audio cannot start: `voice-orb`, `dictation-button`. Players and readers no longer start, or claim to play, after they were stopped: `click-wheel-player`, `media-player`, `speech-player`, `transcript-viewer`, `now-playing-mix`, `message-actions`, `writing-assistant`, `voice-recorder`, `pip-video-card`.
  - A late answer no longer changes something you closed or moved on from: `ai-whiteboard`, `date-reel`, `integrations-directory`, `mcp-servers`, `rich-editor`, `settings-profile`, `skills-library`, `smart-scheduler`, `store-locator`.
  - A drag that is cancelled or cut short changes nothing: `deal-pipeline`, `event-timeline`, `media-dock`, `node-graph-editor`, `org-chart`, `trace-waterfall`, `workflow-builder`, `code-magic-move`.
- **Right-to-left pages**: code, diffs and JSON read from left to right wherever they stand, starting with `code-block`, `json-inspector`, `code-runner`. Swiping works in `product-gallery`, `booking-pill`, `voice-recorder`.
- **Agent Timeline** `agent-timeline` fits a phone.
- **Site Header** `site-header`: a long search label is cut on one line instead of breaking onto two.

## 1.10.5 (2026-12-26) - Data that arrives late, keys that go where you look

If you use Response Stats with only some of its props, install it again: it filled the missing ones with sample numbers.

### Fixed

- **Flame Graph** `flame-graph`: a profile that arrives after an empty first render is drawn. It used to stay blank. A new profile during a zoom no longer leaves the view between the two.
- **Rich Editor** `rich-editor`: in the `/`, `@`, `[[` and `:` menus, Enter and the arrow keys go on from the row under the pointer, and the list scrolls with the arrow keys. With a code block shown as its chart and the caret still in the code, what you type goes into the code. It used to land in the next paragraph, and Backspace deleted text there. A changed `placeholder` shows.
- **Feedback Morph** `feedback-morph`: the note has the focus when the form opens.
- **Event Calendar** `event-calendar`: without a date it opens at `scrollToHour`, not at midnight.
- **Response Stats** `response-stats`: the sample calls play only when you pass nothing about a call. Of a call you do pass, a missing price, model, status or usage shows as a dash or not at all. A retry starts without the speed of the last call.
- **Prompt Editor** `prompt-editor`: a changed `placeholder` shows.
- **Slide to Run** `slide-to-run`: in right-to-left layouts a fast flick counts as forward.
- **CRM template** `template-crm`: the email draft and the timeline of a contact no longer share a React key.

## 1.10.4 (2026-12-25) - Notices of third-party code in every kind of install

### Fixed

- **Notices of third-party code**: items installed straight from the GitHub repository (`shadcn add QuocHuannn/some-uiux/<item>`) keep the copyright line of the projects they are adapted from. 1.10.3 did this for installs from the website's registry only. The code itself is unchanged.

## 1.10.3 (2026-12-25) - Microphones close when they should, and whiteboard objects resize

If you use Voice Form, or Live Waveform's `useMicrophone` with a choice of device, install them again: both could keep or send sound after the person believed the microphone was off.

### Fixed

- **Voice Form** `voice-form`: closing the form while it records drops the recording. It used to be sent to `transcribe` after the form was gone.
- **Live Waveform** `live-waveform`: when a newly chosen microphone cannot be opened, the one before it is closed. It used to stay on behind the status "unavailable".
- **AI Whiteboard** `ai-whiteboard`: the handles around an object resize it, and the dots beside it draw a connector, with a mouse or a finger, in one undo step. Text and `whiteboard-checklist` change width only, and what lies in a frame stays put when the frame's left or top edge moves. A picked connector now has its bar beside it, with Delete. A press without a drag no longer leaves a stray connector, and frames in the overview are always outlines.
- **Notices of third-party code**: more than 120 files adapted from other open-source projects lost their copyright line on install, because the shadcn CLI drops comments above a file's first statement, and those beside a type in a JavaScript project. The line is now in the files you install from the website's registry, further down. To add it to code you already have, install the item again or copy the line from [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## 1.10.2 (2026-12-25) - Everything you install passes lint, and a set of bugs found on the way

1.10.1 made the style kits clean under ESLint in a new Next.js app. This release does it for the whole registry: every component, block and template installs without a lint error or warning. Going through 185 files one by one also turned up faults a visitor could run into, fixed here.

### Fixed

- **Lint**: 490 errors and 75 warnings are gone, most of them React's newer rules on refs and effects. Props and looks stay the same.
- **Rich Editor** `rich-editor`: the page no longer freezes when the caret enters a code block that has a view, such as a chart. The block's tabs work, stay where you left them, and get the right language and read-only state.
- **Media Library** `media-library`: Undo after accepting an AI description no longer shows up on the next file, where it would have written the first file's text; "Write with AI" stops loading when you type over it and save; a file opens with its own text at once.
- **Revision History** `revision-history`: the arrow keys, Home and End move through the list again.
- **Diagram Viewer** `diagram-viewer`: a renderer that answers with something other than an SVG ends in the error message with Try again, not in an endless "Drawing the diagram".
- **Particle Hero** `particle-hero`: a click could stop the animation for good.
- **AI Collaborator** `ai-collaborator`: the bar with colours, duplicate and delete comes back as soon as you let go of an object.
- **Request Logs** `request-logs`: a quick drag across the bars zooms to where you let go.
- **Writing Assistant** `writing-assistant`: the last words of a dictation reach the message box when the browser ends it by itself.
- **Live Waveform** `live-waveform`: choosing another microphone while the first is still opening records from the one chosen last.
- **PiP Video Card** `pip-video-card`: the clip's real length shows before the first play.
- **Transcript Viewer** `transcript-viewer`: a new `duration` shows at once, not only when the audio has loaded.
- **Analyst archive landing page** `template-casebook-landing`: after signing, the slider's knob stays at the end of its track when you leave the step and come back.
- **Prompt Editor** `prompt-editor`: a screen reader is told which variable is highlighted in the list.
- **Smaller ones**: Confidence Marker keeps its label while the card fades; Flame Graph zooms in without shrinking first; Feedback Morph with `defaultOpen` starts at full size; Todo List and Decision Stack finish the animation of a card that is leaving or new; Model Router shows a finished test at once with reduced motion; Branch Graph no longer replays the merge dot on hover.

## 1.10.1 (2026-12-25) - Night Glow takes any words, and the kits pass lint in a new app

A release of fixes for the style kits. Two agents built sites from the kits' prompts, and this is what got in their way: the app window in Night Glow's hero spoke of invoices whatever the product was, an install could end with nothing written, and a new Next.js app reported lint errors in the kits' files.

### Changed

- **Night Glow** `kit-night-glow`: every word of the page is in `night-glow-content.ts`, the app window's included, and its main button is a link like the others.
- **Hero Aurora** `hero-aurora`: `labels` and `menu` set every word of the app window, shown or spoken, so it can hold something else than invoices; `startHref` makes the main button a link; a budget's dot takes a `color`. A new example shows it with a bike share's messages.
- **Kit prompts** say where the demo's words are, what to do with links that lead nowhere, and how to show less content than the demo has.

### Fixed

- **Kit prompts**, `/kits.json` and the `skill-style-kits` skill: the install command works without a terminal. It used to stop at a question nobody could answer, write nothing and report no error.
- **Lint**: the files of all eight kits pass ESLint in a new Next.js app. The errors were in Aura Orb, Rating, Quiz Player, the dither charts' shared code and the code that places floating panels.
- **Night Glow**: the button in the top bar keeps its size when you change its address, and a bill nobody has to approve no longer reads "Nobody, under €250 approves".

## 1.10.0 (2026-12-25) - Style kits: eight finished looks, each checked by eye

Pick a look and your agent builds the rest. A style kit is a finished page for one kind of site: its items, colours and fonts were chosen together, then checked in light and dark, on a desktop and a phone. Choose one on the new Kits page, copy its prompt or run its one command, and change the words. There are eight to start with: a landing page, an AI product, a dashboard, a developer tool, docs, a shop, a portfolio and a course.

### Added

- **Style kits** at [/start](https://someuiux.ventrarocket.vn/start): compare the kits in light and dark, open each one live, and copy its prompt or its install command. Each installs in Next.js and Vite, with its theme and fonts or with pages and items only for a project that has its own.
- **Clear Launch** `kit-clear-launch`
  A calm blue and white landing page for a product you can explain in one line.
- **Back Office** `kit-back-office`
  A grey, dense admin that people can work in all day, in three screens.
- **Dot Matrix** `kit-dot-matrix`
  Mono type and dithered greys for a developer tool or an API, with a green terminal version.
- **Night Glow** `kit-night-glow`
  Violet light on a deep night sky, for an AI product.
- **Plain Docs** `kit-plain-docs`
  Black on white docs and help pages, with nothing between the reader and the answer.
- **Corner Shop** `kit-corner-shop`
  A small shop in sage and paper, from the shelf to the checkout and the order page. Its photos are samples and are not installed.
- **Studio Wall** (beta) `kit-studio-wall`
  Big type, square corners and one red, for people whose pictures do the talking. Its photos are samples and are not installed.
- **Streak Club** (beta) `kit-streak-club`
  Soft, round and a little silly, for something people should come back to tomorrow.
- **For agents**: `/kits.json` lists the kits, every kit has a prompt that goes from the install to comparing the result with the checked pictures, and the skill `skill-style-kits` teaches the same steps.
- **Fonts** as registry items: Inter, JetBrains Mono, Space Grotesk, Fraunces, Archivo and Nunito, such as `font-inter`.
- **Theme tokens**: `--font-heading` sets the font of section and page headings, `--su-brand` the light in the glow items, and `--su-code-*` the colours of code. Without them everything looks as before.

### Changed

- **Square themes** are square throughout: with `--radius: 0`, buttons, form fields, tabs, code blocks and terminals drop their corners too. This shows in Terminal, Swiss Grid, Neo Brutalism and Bauhaus.
- **Violet Bloom, Tangerine and Bauhaus**: glow items now light up in the theme's own violet, orange and red.
- **Hero Aurora** `hero-aurora`: the main button takes the theme's primary colour, like the main button of every other section.
- **Team Grid** `team-grid`: `variant="portrait"` for a small team with good photos.
- **Case Studies** `case-studies`: a card can show a picture of the work.
- **Delivery Tracker** `delivery-tracker`: `startGlyph` puts your own mark where the route starts.
- **Dither Heatmap** `dither-heatmap`: `snap` keeps every gap one dot wide.
- **Pricing Card** and **Pricing Plans**: `ctaSize="lg"` matches the size of the page's main button.
- **Vietnamese headings** under `lang="vi"` get a taller line, so stacked marks clear the line above.

## 1.9.0 (2026-12-25) - Everyday websites, part two: sixteen more, with shop, podcast, form and photo pieces

Forty-five new items. Sixteen are whole websites and apps for everyday jobs, each built around one idea from its subject: a wedding, a charity, walking tours, a fitness studio, a guesthouse, a tool library, a museum, a band, a podcast, a forum, recipes, home repairs, a notary's office, a personal site, a parcel's journey and a household budget. Around them are the parts such sites need: opening hours, a store locator, product reviews, a menu board, add to calendar, an episode player, forms that say what is missing and what a press will do, and new ways to show photos, video and records.

### Added

- **Wedding** `template-wedding`
  A couple's site built around one group photograph with a hole in it: a guest finds the invitation, answers for the whole household event by event, steps into the picture, and can change the answer until the deadline.
- **Charity** `template-charity`
  A small charity where a washing line is the calculator: every piece of laundry is one load your money pays for after the card fee, given once or monthly, with receipts, a declined card handled, and volunteer shifts with real places.
- **Walking Tours** `template-walking-tours`
  Guided walks where every day is a strip map timed to your own legs: say how fast you walk and how long a day may be, see which stretches run past sunset, and book places on a departure.
- **Fitness Studio** `template-fitness-studio`
  A timetable as a wall of papers with tear-off tabs: every tab is a place, a full class has a waiting list, passes are bought on the way, and giving a place back says what happens to the class you paid for.
- **Museum** `template-museum`
  A lock museum whose calendar is a key cabinet: a key is a day, its teeth are the times to come in, cut as deep as the places left, with timed tickets you can move or cancel and three locks to open by hand.
- **Band** `template-band`
  A working band's site where you hear the record from the place you would stand: drag the cross across the room on the tour, find the show near you, and put tickets, records and shirts in one basket.
- **Parcel Tracking** `template-parcel-tracking`
  A courier's tracking page as one drawing cut open: the boxes before yours are the doors still to visit, and another day, a neighbour or a collection point shows where the parcel would go before you confirm.
- **Household Budget** `template-household-budget`
  A money app for two adults where what is safe to spend is a loaf with a slice for every day until payday: sort a purchase, move money between pots, plan a bill or settle up, and see the slice change first.
- **Recipes** `template-recipes`
  A cook's site seen from above the hob: servings scale the pan and the batches, what is in the house picks the dish, and in cooking mode the rim of the pan is a timer that survives a reload.
- **Home Repairs** `template-home-repairs`
  A repair crew's site where you tap along with the drip: it says when the bucket is full and which visits come before that, narrows a price range with every answer, and puts what to do right now first.
- **Forum** `template-forum`
  A forum about one moped where every solved question names the part it was: describe the fault and the drawing lights up the usual causes, with drafts that survive, quotes, follows and moderation that can be undone.
- **Podcast** `template-podcast`
  A show about noises in the house, every episode a noise in huge letters you press to hear: spell the one you have to find its episode, or type a word to land on the second it was said.
- **Guesthouse** `template-guesthouse`
  Five rooms as a patchwork quilt: every strip is a room, every patch a night, and a missing patch is taken. It finds one room, two for a family or a change halfway, gives the full price before the card, and lets you move or cancel.
- **Tool Library** `template-tool-library`
  A neighbourhood lending library as a tool wall: what is home hangs on its hook, what is out leaves a red shape with the day it is back. Pick a job, reserve what it takes, renew, return, and report what broke.
- **Notary Office** `template-notary-office`
  A small notary's office that shows the signature page first: a line for everybody who must be there with what each brings, the fee and the time it takes, slots that suit all of them, and a seal that comes up as things are ready.
- **Personal Site** `template-personal-site`
  One person's site with writing at its centre: the introduction is made of first sentences, and pressing one unfolds the post right there, with notes, drafts, footnotes, code, search, RSS and mail.
- **Add to Calendar** `add-to-calendar`
  One button that puts an event in any calendar, with a file that survives time zones, clock changes and whole days, and that can later move or cancel an entry.
- **Opening Hours** `opening-hours`
  Whether a place is open right now, on its own clock, then the week: lunch breaks, nights past midnight, holidays by name and a warning before closing.
- **Store Locator** `store-locator`
  Find the nearest shop by name, street, town or your position, with a list and a map in step and each shop's hours.
- **Product Reviews** `product-reviews`
  The reviews part of a product page: filter by score, customers' photos, helpful votes, and a form that keeps every word when sending fails.
- **Menu Board** `menu-board`
  A menu to read from across the counter, on painted tin, slate or paper, with sizes, dietary marks and dishes struck through when they run out.
- **Reading Comfort** `reading-comfort`
  Lets a reader set text size, line spacing, width and paper colour for one article, remembered on the device, with the line being read held in place.
- **Episode Player** `episode-player`
  Plays a podcast episode with a waveform split into chapters, a transcript that follows, bookmarks, speed and resume, and a hook for the rest of the page.
- **Org Chart** `org-chart`
  Who reports to whom, to drag, zoom, fold and search, and an indented list on a phone.
- **Email Composer** `email-composer`
  Write an email inside your product: people as chips, Cc and Bcc, files with progress, a few seconds to stop a send, and Send later.
- **Energy Flow** `energy-flow`
  Panels, battery, grid and home with dots that run faster the more power there is, a day to drag through, and totals that always match.
- **Interest Picker** `interest-picker`
  A sign-up question where the chips you press fly into a tray whose empty places show how many are still needed.
- **Blocked Button** `blocked-button`
  A button that is not ready and says why: it stays focusable, names the first thing missing and takes you to it.
- **Outcome Button** `outcome-button`
  A button that widens on hover or focus to say what a press will do, with the room kept free so nothing moves.
- **Progress Submit** `progress-submit`
  A submit button that fills as its form does and goes to the next thing to fill in when pressed early.
- **Score Survey** `score-survey`
  One question answered 0 to 10 or on an arc, then a second one that depends on the score.
- **Daylight Range** `daylight-range`
  Pick a start and an end on the sky of a real place and date, with night, twilight and day where the sun puts them.
- **Scratch Reveal** `scratch-reveal`
  Foil to rub off with a finger or the mouse, with a plain button that opens it too.
- **Price Estimate** `price-estimate`
  A price range that narrows with every answer, and says how much each answer is worth before you give it.
- **Donation Form** `donation-form`
  Give once or monthly, an amount of your own, the card fee covered if you like, and what the money pays for.
- **RSVP Form** `rsvp-form`
  One answer for a whole household, person by person and event by event, with meals and a note, changeable until the date.
- **Stay Calendar** `stay-calendar`
  Several rooms night by night, with taken nights, minimum stays and the full price of what you pick.
- **Named Timers** `named-timers`
  Several timers with names that keep the right time through a reload and ring where you are.
- **Tear-off Tabs** `tear-off-tabs`
  A notice with paper tabs along its foot: pull one off to take a place.
- **Photo Accordion** `photo-accordion`
  A row of photos where the chosen one opens wide with its words and button, stacked on a phone.
- **Video Lightbox** `video-lightbox`
  A poster that grows into its player and shrinks back when you are done.
- **Clothesline** `clothesline`
  Prints pegged on a line that sway as you pull them along, and rest when nobody touches them.
- **Record Player** `record-player`
  A turntable for an album: set the needle down where you want to listen, or use the plain slider and track list.
- **Card Index** `card-index`
  A box of cards with staggered tabs that flips to the one you pick.
- **Light Dimmer** `light-dimmer`
  A dimmer that turns the lamps in a photo of a room up and down.

### Changed

- **Templates** page: a new kind, Community and causes, and more local businesses, events and sites built on writing.
- **Command Menu** `command-menu`: with an `ask` handler, Tab turns the search into a question and the answer streams in place with its sources and next steps.
- **Approval Prompt** `approval-prompt`: a shell command can be read back in plain words before you approve it, and what it does not understand it says so.
- **Calendar** `calendar`, **Date Picker** and **Date Range Picker**: `today` and `timeZone`, and the day moves on at midnight while the page is open. **Booking Card** and **Day Agenda** open on today in their own time zone.
- **Fader** `fader`: an optional motor that drives the cap to a recalled value and lets go when you grab it.
- **Elastic Slider** `elastic-slider`: `orientation="vertical"`.
- **Map View** `map-view`: `fit` frames the markers you name.
- **Switch** `switch`: takes `aria-describedby`.
- **Pagination** `pagination`: Previous and Next stay in the tab order at either end, and a last page with one item reads "6 of 6".
- **Switch, Accordion, Checkbox, Alert, Dialog, Card and Pagination** have sixteen new examples from real situations.

### Fixed

- **Dialog, Sheet and Responsive Dialog**: pressing Escape several times while the app refuses to close no longer leaves a dialog that cannot open again, and a closing Dialog keeps its layout to the last frame.
- **Data Grid** `data-grid`: the grid no longer jumps when you press a column header, a ticked row keeps its cells when columns change, and hiding a column keeps the focus.
- **Checkbox** `checkbox`: `aria-invalid` shows.
- **Button, Checkbox, Radio Group and Segmented Control** keep their outline, tick, dot and chosen side in forced-colours mode.
- **Infinite Moodboard** `infinite-moodboard`: Tab leaves the board instead of going round inside it.
- **Agent skills** land in the root of a Vite project instead of under `src/`.
- **Hero Globe** `hero-globe`: no blank frame while the window is resized.
- **Toc Progress** `toc-progress`: the line stays right after the list was hidden and shown again.
- **Waveform** `waveform`: dragging to the end no longer widens the page on a phone.

## 1.8.0 (2026-12-23) - Eight everyday websites, a homepage built around templates, photo pieces, and lighter pages

Twenty-four new items. Eight are whole websites for everyday jobs: a restaurant, an illustrator's portfolio, a conference, a magazine, an estate agency, a job board, a clinic and a learning app, each built around one idea from its subject. Eight are for photos and video, and eight are product controls such as a currency swap, a week rail and a pixel editor. The homepage now shows a real template next to the prompt that builds it, templates have their own page sorted by kind of site, and most pages of the site load far less JavaScript.

### Added

- **Restaurant** `template-restaurant`
  A restaurant that cooks on one fire a night: move a knob along the fire's temperature and the menu shows what is on at that hour, with allergens, a diet filter, opening hours on the restaurant's own clock and a reservation you can change or cancel.
- **Illustrator Portfolio** `template-portfolio`
  Work shown at its true size on a cutting mat, from a postage stamp to a gable wall: pull a tape measure to walk between pieces, open one at its own address, and send a commission that asks how big the thing is.
- **Conference** `template-conference`
  Two days in three rooms drawn as coloured warp: the sessions you pick become one thread through the programme, clashes come with ways out, times read in the venue's zone or yours, and the ticket that covers your picks is worked out for you.
- **Magazine** `template-magazine`
  An independent magazine held together by a handrail that carries the contents: reading paints it and keeps your place, with full articles, margin notes, a search that reads every word and a choice of paper, files or one copy.
- **Property Listings** `template-property-listings`
  An estate agency where every home is drawn as the front of its building and opens its shutters when it fits your filters, with a list and a drawn map in step, saved homes side by side, floor plans, monthly bills and viewings on real times.
- **Job Board** `template-job-board`
  Night work in one city, every job a strip on the same clock: two handles filter by start and finish, near misses stay below with how much they miss by, and an application keeps its draft through checks, a failed send and a job that closes.
- **Clinic Booking** `template-clinic-booking`
  A vet practice whose waiting-room bench is the calendar: every cushion is twenty minutes and you can see who sits beside you, with help choosing a visit, a short form and a visit you can move, cancel or save.
- **Learning App** `template-learning-app`
  What a learner opens after buying the course: birdsong in six mornings, five kinds of checked question, wrong answers put side by side with the right one, a review list, a streak and a dawn chorus that grows as you learn.
- **Photo Reflow** `photo-reflow`
  Two to eight photos in one frame that rearranges: switch between a mosaic, a feature and an even row, press a photo to give it the large place, and press the large one to fill the frame.
- **Lenticular Print** `lenticular-print`
  Two or more photos behind narrow ribs, like a postcard that changes as you tilt it: drag across it, or turn it from the arrow keys or the names under it.
- **Photo Details** `photo-details`
  A photo with its file details tucked under it: a sheet of facts rises over the lower half while the picture slides up, and nothing below the card moves.
- **Attachment Fill** `attachment-fill`
  Upload progress as the photo itself: each thumbnail fills with its own colours as the file goes up, and a failed one becomes a retry button that says why.
- **Hover Image List** `hover-image-list`
  An index of links in large type: point at a line and its picture trails the pointer; on touch every line carries its own thumbnail.
- **Colour Brush** `color-brush`
  A black and white photo whose colours come back in dry-brush strokes where you paint, with the mouse, a finger or the arrow keys.
- **Inline Testimonials** `inline-testimonials`
  Customer quotes woven into a paragraph: press a name and the text parts under that line to unfold what they said.
- **Video Ambient** `video-ambient`
  A soft glow around any video player in the colours of the picture playing, read only while it plays in view.
- **Storage Sweep** `storage-sweep`
  What fills a disk or a plan as a map of small blocks: tick the rows that can go and their blocks crumble out once your backend has really cleared them.
- **Phase Ledger** `phase-ledger`
  A day of phases, such as sleep or a driver's shift, along the hours; switch to the week or the month and the blocks drop into bars.
- **Week Rail** `week-rail`
  Seven days in a row, each with a ring for how much is done: swipe to other weeks without changing the chosen day.
- **Currency Swap** `currency-swap`
  Exchange money between two currencies from either side of the form, with a rate that runs out and renews, the fee, a balance check and the order's result.
- **Route Compare** `route-compare`
  Choose how work is split between models, carriers or providers by looking at the split: branches as wide as their share, and the cost against the one in use.
- **Grip Textarea** `grip-textarea`
  A text area whose resize corner works with a finger, a mouse and the arrow keys, and fits the text on a double press.
- **Certificate Unroll** `certificate-unroll`
  A certificate that arrives rolled up under a ribbon and opens from the middle, with a border and seal drawn to fit any size.
- **Pixel Editor** `pixel-editor`
  A small editor for icons, avatars and patterns: draw, erase, fill, lines and mirroring on a grid of any size, all of it from the keyboard too.

### Changed

- **Site**: the homepage opens on a real template beside the prompt that builds it: pick a kind of site and the picture, the prompt and the install command follow. Templates come second as a board of pictures, one page cut into eight themes shows the 22 looks, and the page is about a third shorter.
- **Templates** have their own page, `/templates`, sorted by kind of site, with large pictures, search and a Live button; each kind has its own address.
- **Gallery**: every group shows its first items with Show all, search ranks by how well an item matches, and what you opened stays when you come back.
- **What's new** marks what changed since your last visit, search opens on the pages you viewed last, and any item page can be saved.
- **Installation**: the docs and the README show the shortest install, straight from GitHub: `npx shadcn@latest add QuocHuannn/some-uiux/<item>`.
- Pages load less JavaScript: links fetch the next page only when you point at them or focus them, and search, sign-in and the example code load when they are used.

### Fixed

- **Site**: dark mode no longer flashes white while a page loads, and a script that fails to load no longer takes the page down with it.
- **Docs**: long inline code wraps on a phone, so Installation, Skills and AI and MCP no longer scroll sideways.
- **Meeting Notes Landing** `template-meeting-notes-landing`: in dark mode the highlight sits behind the headline instead of covering the line above.
- **Storefront** `template-storefront`: the brand link's accessible name matches what it shows.
- **Sidebar** `sidebar`: an item listed in two groups is counted once.

## 1.7.0 (2026-12-22) - Eight chart types, design-tool and inspector controls, paper and tactile pieces, three templates, and a homepage for agents

Thirty-nine new items: box plot, candlestick, bump, likert, quadrant, marimekko, parallel and venn charts; an agent playground, a transfer modal and a checklist tour; pinned lists, tab folders, ink filters, a download fold and field trace for forms; design-tool measures such as a squircle, ratio and dimension frames, a measure lens and a folder cascade; inspector controls (an XY pad, angle, vector and monitor fields and a control panel); paper, water and ticket pieces; dither and film gradients; a decision matrix; and incident console, course detail and canvas editor templates. Existing items gain a slider ruler, linked columns for resizable panels, snapping in compare slider, an Archived section in conversation list, folding in subagent list, a hue wheel in color picker, single sign-on in auth card, an inline setup wizard and an API reference page in the docs site template. The homepage now introduces the kit as your agent's UI kit, for every kind of site, and template pictures show the real page again.

### Added

- **Agent Playground** `agent-playground`
  A compact place to try an agent: the prompt, the model and a temperature ruler with Precise, Balanced and Creative stops, a run you can stop with its steps as a trace, two runs side by side, and Restore for the settings of the last good run.
- **Transfer Modal** `transfer-modal`
  Review one outgoing payment and send it: both accounts, the rate and what arrives, status lines while it sends, a sent view when the money lands, and the reason in place when it is declined.
- **Control Panel** `control-panel`
  A tweak panel drawn from a settings object: each key gets the field that fits its type, folders nest and fold, the values come back typed as one object, and the header resets everything or copies the values as JSON.
- **Dither Gradient** `dither-gradient`
  A slow, flowing gradient of up to eight theme colours printed as crisp dither cells, which the pointer pushes and swirls.
- **Film Gradient** `film-gradient`
  Slow sweeps of light under a fine film grain, like a still from a dark cinema reel: a halo, curtain folds, a falling veil or a horizon ribbon, looping without a seam in your theme's colours on a dark or light ground.
- **Checklist Tour** `checklist-tour`
  Setup tasks and their walkthrough in one floating surface: a checklist in a corner that travels to the control for the next task as a hint, ticks the task off when you use the control, and remembers where you stopped.
- **Field Trace** `field-trace`
  When a submit fails, thin lines draw from the button around the form to every field that still needs work, and each pulls back as its field is fixed.
- **Ink Filters** `ink-filters`
  A results count with a row of filter chips: each chip you turn on slides beside the count and flows into it like ink, and the count rolls to its new value.
- **XY Pad** `xy-pad`
  Two numbers on one surface: press to place the point and drag it, Shift for fine moves and Escape to put it back, with a real slider per axis for keyboards and screen readers.
- **Angle Field** `angle-field`
  An angle as a settings row: a small dial that turns all the way round beside an input in degrees, stepping past 359° back to 0°, in compass or maths convention.
- **Vector Field** `vector-field`
  Two to four numbers as one row of scrubbable fields, such as an export size or a padding, with an optional link that keeps their proportions.
- **Monitor Field** `monitor-field`
  A live value as a settings row: the latest reading over a line of the last few seconds, resting off screen, slowing under reduced motion and pausable.
- **Ratio Frame** `ratio-frame`
  A size panel for exports and canvases: a preview that glides to the shape, preset ratios, scrubbable width and height, and a lock that keeps the ratio exact through any number of edits.
- **Dimension Frame** `dimension-frame`
  A design tool's selection frame on its own: eight handles, width and height pills you can click to type an exact size, keyboard resizing, and Escape to undo a drag.
- **Download Fold** `download-fold`
  A download link drawn as a folded document that shows real progress, offers Cancel and becomes a short receipt with the file's name, type and size once it is saved.
- **Tab Folders** `tab-folders`
  A compact tab strip where picked tabs gather into named, coloured folders that fold away to a count and open again.
- **Pinned List** `pinned-list`
  Pinning lifts a row into a pinned group at the top and unpinning glides it back to its place, with one Tab stop, P to pin and a cap on the pinned group.
- **Invoice Pleat** `invoice-pleat`
  A billing row whose invoice leaves the row as folded paper and unfolds in the middle of the screen into a readable sheet with Download and Close.
- **Folder Cascade** `folder-cascade`
  Filing by drag: hold a file over a folder and it springs open into its subfolders, level after level; from the keyboard the same cascade is a menu with Move here at every level.
- **Squircle** `squircle`
  Superellipse corners for any element, traced from its own size and redrawn when it resizes, with an optional hairline on the same curve.
- **Measure Lens** `measure-lens`
  Inspect mode for a live layout: drag a box to read each element's real size, radius, padding and gap, or step through the elements from the keyboard.
- **Emboss Surface** `emboss-surface`
  A material surface with its content raised out of it or pressed into it: emboss, deboss, plaster or metal, every highlight and shadow mixed from the surface colour, with a light that can turn towards the mouse.
- **Mail Pocket** `mail-pocket`
  An envelope in a theme colour with a card tucked inside that slides up out of the pocket on a press, and peeks out on hover.
- **Paper Toss** `paper-toss`
  Delete a file by throwing it away: drag it and it crumples into a ball, flick it into the bin under gravity, and a hit leaves a deleted row with Undo; a plain press or Enter throws a clean shot.
- **Voucher Drift** `voucher-drift`
  Coupon chips on a small order summary: a pressed chip dissolves into coloured grains that drift down to the total, which rolls to the lower price, and the chip becomes an applied row with Remove.
- **Tidal Gauge** `tidal-gauge`
  How full something is, drawn as a round glass vessel whose liquid drifts in slow waves, glides to each new level and sloshes towards the side it moved.
- **Step Layers** `step-layers`
  Steps drawn as an isometric stack of plates beside a numbered list: the current step's plate lifts out with its name, the list opens its note, and the arrow keys walk the steps, mirrored on right-to-left pages.
- **Decision Matrix** `decision-matrix`
  A few options side by side, one column each, against criteria grouped into sections: pick, add and remove columns, see each row's winner among the columns on screen, and hide the rows where every column agrees.
- **Box Plot Chart** `box-plot-chart`
  Distributions side by side: a box for the middle half, the median, whiskers and outliers, from raw values or ready quartiles, upright or sideways.
- **Candlestick Chart** `candlestick-chart`
  Open, high, low and close per period, hollow when the price rose and solid when it fell, with an optional volume strip and moving average.
- **Bump Chart** `bump-chart`
  Rank over time: one line per item through its place in each period, ties marked, and a gap where an item was not measured.
- **Likert Chart** `likert-chart`
  Survey answers as diverging bars around a centre line, for any odd or even scale, mirrored on right-to-left pages.
- **Quadrant Chart** `quadrant-chart`
  A scatter split into four named quadrants at the medians or your own thresholds, with names placed only where they cover no other name, point or title.
- **Marimekko Chart** `marimekko-chart`
  Shares two ways at once: columns as wide as each group's share of the total and cells as tall as each category's share inside it.
- **Parallel Coordinates Chart** `parallel-chart`
  Many measures per item: one axis per measure with its own scale and one line per item, with axes that flip when lower is better.
- **Venn Chart** `venn-chart`
  Overlap between two or three sets with a count in every region; pointing at a region lights its exact shape.
- **Incident Console** `template-incident-console`
  An on-call console: incidents grouped by status, most severe first, with search and filters, an inspector beside the list (or a sheet on a phone) to move an incident on, raise it, take command and post updates, and Declare incident for a new one.
- **Course Detail** `template-course-detail`
  A sales page for one course: the pitch, a syllabus with free preview lessons, the teacher and reviews filtered by star, beside a sticky enrolment rail with a self-paced or cohort start (full cohorts shown but closed), a weekly pace that works out when you finish, and the error in place if enrolling fails.
- **Canvas Editor** `template-canvas-editor`
  A small design tool for one fixed-size page: layers picked on the artboard or in a rail, dragged and resized with handles that snap to edges, centres and other layers, edited in an inspector, with undo and redo; on a phone the rail and the inspector become tabs.

### Changed

- **Slider** `slider` takes `ruler`: a graduated scale with a ridged handle instead of the track, where the ticks up to the value take the primary colour and stretch a little near the pointer.
- **Docs Site** `template-docs-site` has API reference pages: the verb beside each endpoint in the sidebar, a request line you can copy, parameters, the call in cURL, TypeScript or Python, and an example response. The header's API link opens them.
- **Compare Slider** `compare-slider` takes `snap`: drags and clicks stop only on multiples of `step`.
- **Conversation List** `conversation-list`: a chat marked `archived` moves out of the day groups into a folded Archived section with its count, which a search opens; `onArchive` adds Archive and Unarchive to the row menu.
- **Subagent List** `subagent-list` takes `collapsible`, with `defaultCollapsed`, `collapsed` and `onCollapsedChange`: the heading folds the list, and while folded it still counts the helpers that stopped or failed.
- **Color Picker** `color-picker` takes `layout="wheel"`: the hue on a ring, with the saturation and brightness square inside it.
- **Resizable Panels** `resizable` exports `ResizableColumns`: linked columns that share one width, resized by any divider or the keyboard and settling on a few set sizes.
- **Auth** `auth-card` can send an email to single sign-on: when `onLookup` says the address's domain signs in with a provider, a step offers Continue to that provider (`onSso`), with Use a password instead only where the domain allows it.
- **Setup Wizard** `setup-wizard` takes `layout="inline"`: every step in one column, the open one expanded under its title and finished ones folded to one line with their `summary` and Edit.
- **Data Grid** `data-grid`: dragging a column header shows the column moving with the pointer and marks where it came from, so the header no longer shows a grab cursor. The date editor's calendar names its weekdays and starts its week in the grid's locale (the reader's when the grid has none) instead of always on Monday. `onUndoRedoSkip` can take over the notice shown when undo or redo leaves cells alone.
- **Site**: the home page presents some-uiux as your agent's UI kit for landing pages, dashboards, online stores, admin panels, docs sites and AI apps. The first screen has three things to copy (the command that teaches your agent the kit's skills, an item's install command and a prompt to paste into your agent) and template counts for each kind of site, and the templates now come right after the wall of items, grouped by kind of site. Page titles, the footer and the introduction say the same.

### Fixed

- **Data Grid** `data-grid`: sorting or filtering no longer stretches a cell selection over rows that were not selected. Undo and redo leave cells whose value changed since the step was recorded, and say how many. A column pinned to the right lands inside the columns pinned there already. Moving to a cell no longer scrolls off by the width of the scrollbar, and a cell too wide to fit between pinned columns shows its start.
- **Compare Slider** `compare-slider`: arrow keys after a drag land on a multiple of `step`, and a press on a link, button or field inside either layer reaches that control instead of moving the divider.
- **Tour** `tour`: on a short screen, such as a phone on its side, the card stays whole and scrolls inside itself.
- **Relative Time** `relative-time`: on a narrow phone a time-zone row wraps instead of cutting the zone's name short.
- Numbers that roll on the shared Odometer (Billing Toggle, Ink Filters and the other items with rolling digits) keep their digits in order on right-to-left pages, so 15 no longer reads 51.
- **Sidebar** `sidebar` and **Docs Site** `template-docs-site`: two on one page no longer share ids, so each section toggle opens its own list and each table of contents follows its own page. A Docs Site page you move to opens at its top.
- **Gallery**: template pictures show the whole page instead of only its nav bar on a blank background, and a template tile's live preview fills the tile on hover.

## 1.6.0 (2026-12-21) - More safeguards, an engagement set, tactile and expressive controls, locale and address inputs

Forty-five new items: streak cards, medals, rankings, levels and boosts for the Engagement group; safeguards that read an infrastructure plan back, budget characters across channels, clean pasted IDs, cool down repeated actions, count down the trash and roll a feature flag out with an exact read-back; regex, weekly hours, snooze, locale and address inputs; tactile controls such as an annunciator, a toggle lever, a latch checkbox and a keycard; motion pieces such as glitch text, a digital clock, a cylinder carousel, an arc picker, a path marquee and a pixel trail; and a lasso search, a floating label, value flashes and an expressive slider. Rating, Drawer, Date Picker, Context Menu, Avatar, Avatar Upload, Data Table and four more items take new optional props. Fixes cover the Slider in Chromium fieldsets, right-to-left Time Picker and Switch, the Context Menu on touch, and field, panel and tooltip outlines in Windows contrast themes.

### Added

- **Streak Card** `streak-card`
  A streak summary that encourages without pressure: this week as rings, the longest run and banked rest days, with a compact `StreakBadge`.
- **Milestone Grid** `milestone-grid`
  A collection of milestones as medals: earned ones in tier colours, locked ones with their progress, hidden ones kept secret, and `MilestoneBadge` for a single medal.
- **Leaderboard Rankings** `leaderboard-rankings`
  A ranked list of people that keeps your own place in view, with shared ranks for ties and folded gaps that open in place.
- **Points Levels Timeline** `points-levels-timeline`
  The levels of a points system on a vertical rail that fills to where you are.
- **Points Boost** `points-boost`
  A callout for a time-limited points multiplier that informs without rushing: an end time in your time zone, no ticking seconds.
- **Glitch Text** `glitch-text`
  Text with a bad-signal glitch that loops or wakes on hover, plays one burst when the text changes and holds a still colour fringe under reduced motion.
- **Digital Clock** `digital-clock`
  The time on seven-segment digits in any time zone, 24 or 12 hours, read to screen readers to the minute.
- **Corner Badge** `corner-badge`
  A badge that grows out of a card's corner, or a cutout that seats an avatar or icon.
- **Metallic Button** `metallic-button`
  A quiet button in a polished chrome frame, with one reflection on hover or keyboard focus.
- **Cylinder Carousel** `cylinder-carousel`
  An endless loop of items on the wall of a cylinder, inside or out, with drag, flick, buttons and an optional auto-roll you can pause.
- **Arc Picker** `arc-picker`
  One choice from a list whose words lie on a curve, built on native radios.
- **Consequences** `consequences`
  The list inside a confirmation: what the action removes or changes, with counts, the names affected and what stays.
- **Infra Plan Readback** `infra-plan-readback`
  Reads an infrastructure plan back before apply, destroys and replacements first, and keeps Apply locked until each data store loss and each action it does not recognise is ticked.
- **Char Budget** `char-budget`
  A message box measured against every place the text is going at once: a short post, SMS parts, a long post and a search snippet, counted as people see characters.
- **Clean Paste Input** `clean-paste-input`
  A field for IDs, codes and handles that removes the invisible characters a copy drags along, with Undo, and flags look-alike letters from other scripts.
- **Cooldown Button** `cooldown-button`
  A button for actions that cost something each time that waits longer after each attempt and says why.
- **Trash Countdown** `trash-countdown`
  A soft-delete trash where each item says how long it has before it is deleted for good.
- **Regex Input** `regex-input`
  A regular expression field that explains errors in plain words, warns about patterns that can hang, and tests live against your text in a worker it can stop.
- **Weekly Hours** `weekly-hours`
  Opening or working hours per weekday, with split shifts, overnight ranges, overlap checks and copy to every day with Undo.
- **Floating Label** `floating-label`
  A text field whose label never goes away: it rests where the value goes and rises to the edge on focus, with no jump for autofilled or prefilled values.
- **Value Flash** `value-flash`
  Marks a number at the moment it changes, with a direction mark and words, never by colour alone.
- **Hide On Scroll** `hide-on-scroll`
  A toolbar that slides away while you read down and comes back on scroll up or keyboard focus, with `useHideOnScroll` for the page's own scroll.
- **Press Depth** `press-depth`
  A physical press for any control: it sinks and leans toward where you pressed, keeping the control's own role and focus ring.
- **Tap Coin** `tap-coin`
  A metal coin that tips toward the spot you tap, with a +N that floats up and a count.
- **Scroll Screenshot** `scroll-screenshot`
  A frame onto a tall page capture that scrolls the page past on hover or from the keyboard and glides back.
- **Notification Prompt** `notification-prompt`
  A soft ask before the browser's permission prompt that never asks on load, with honest states for allowed, blocked and unsupported.
- **Baseline Status** `baseline-status`
  How safe a web platform feature is to use, for docs: the Baseline tier and since when, on a pill or a card.
- **Rotary Dial** `rotary-dial`
  A ring of labels that turns under a fixed pointer, like a mode dial.
- **Video Steps** `video-steps`
  A looping clip beside the steps it shows: the list follows playback and a click jumps the clip there.
- **Quantity Slider** `quantity-slider`
  How much to order, set with a field, a slider with labelled stops and an optional unit switch.
- **Event Timeline** `event-timeline`
  Dated events as cards on a track you drag or step through, the one in focus full size on the centre line.
- **Feature Flag Rollout** `feature-flag-rollout`
  A percentage and segment rollout per environment that reads back exactly who gets the flag before it is saved.
- **Snooze Picker** `snooze-picker`
  Put something off until later today, tomorrow, the weekend, next week or a time you pick, each preset worked out in the reader's time zone, across daylight saving changes.
- **Path Marquee** `path-marquee`
  Cards, images or chips that loop along a curve: a wave, an arc, an oval or an SVG path you draw; focusing an item glides it to the middle.
- **Media Between Text** `media-between-text`
  A line of text whose words part to let a small image or a muted video open up between them, with no layout shift.
- **Screensaver** `screensaver`
  An element that drifts across a box and bounces off its walls, now and then landing square in a corner.
- **Pixel Trail** `pixel-trail`
  A background grid of pixels that light up under the pointer or a dragging finger and fade behind it.
- **Annunciator** `annunciator`
  A panel of lamp windows, one per condition: a new alarm flashes once a second until someone acknowledges it, and each is announced once.
- **Toggle Lever** `toggle-lever`
  An on/off switch built like a lever toggle on a plate, flipped by a tap, the keyboard or a push past centre.
- **Latch Checkbox** `latch-checkbox`
  A native checkbox built like a latching push-key that sinks past its catch and stays down while checked.
- **Keycard** `keycard`
  An access card in a swipe reader that a tap, a click or the keyboard can run, as well as a drag.
- **Expressive Slider** `expressive-slider`
  A single-value slider with a character of its own: a wave of bars that crests at the value, a value bubble that leans with the drag, or a thumbless liquid fill.
- **Locale Picker** `locale-picker`
  A language and region picker that lists each locale under its own name, with the browser's languages pinned on top and the text direction reported with each pick.
- **Address Input** `address-input`
  Postal address fields that follow the chosen country's order, labels, required fields and postcode shape, for eleven countries, with honest generic fields for the rest.
- **Lasso Search** `lasso-search`
  Draw a glowing loop around anything on a surface, or walk the targets from the keyboard, and a result sheet rises with what you caught.

### Changed

- **Rating** `rating` exports `RatingBreakdown`: the average with a bar per score, and rows that can filter.
- **AI Paste Guard** `ai-paste-guard` exports `stripInvisible` from its paste scanner.
- **Avatar** `avatar`: `AvatarGroup` takes `fan`, which parts the stack around the face you point at.
- **Proximity Text** `proximity-text` takes `trigger="hover"` (letters thicken one after another on hover and focus) and `trigger="breathe"` (a slow, endless wave), with `stagger` and `period`.
- **Decode Text** `decode-text` takes `replayOnHover`.
- **Wave Text** `wave-text` takes `variant="flip"`: each letter rolls over like a small cube.
- **Date Picker** `date-picker` takes `sanity`: it reads the day back and questions a year typo, the wrong side of today or a weekend, with a one-press fix.
- **Context Menu** `context-menu` takes `peek`: while the menu is open the page blurs and dims and the region lifts above it.
- **Avatar Upload** `avatar-upload` takes `progressStyle="dither"`: the photo itself is the progress, filling in from a two-tone dither to full colour.
- **Data Table** `data-table` takes `glide`: rows travel to their new place on sort, filter or search.
- **Drawer** `drawer` takes `snapPoints`, `snap`, `defaultSnap` and `onSnapChange`: heights the sheet rests at, by drag or from the keyboard. Without `snapPoints` it works as before.

### Fixed

- **Slider** `slider`: inside a fieldset in Chromium, the thumb could vanish and drop keyboard focus when the value bubble changed; the value bubble also stays inside the slider from the first paint.
- **Time Picker** `time-picker` reads left to right on right-to-left pages, and its arrow keys move the same way.
- **Switch** `switch`: on right-to-left pages an "on" knob sits at the end of the track instead of sliding past it.
- **Decode Text** `decode-text` keeps the text in order on right-to-left pages while it decodes.
- **Context Menu** `context-menu`: on touch screens, lifting the finger after a long press no longer clicks the region or pulls focus out of the menu that just opened, so Escape and the arrow keys work straight away.
- Fields (Input, Textarea, Select, Combobox, Date Picker, Time Picker, Number Field, OTP Input and every field built on the shared field look), floating panels (Menu, Context Menu, Popover, Hover Card, picker panels) and tooltips keep a visible outline in forced-colours mode (Windows contrast themes), with a Highlight outline on focus; OTP digits no longer show twice there. Normal rendering is unchanged.
- **Marquee** `marquee`: the Pause / Play button no longer also reports a pressed state, so screen readers stop hearing "Pause, pressed"; its label says what a press does.

## 1.5.0 (2026-12-21) - Safeguards, hard inputs, tactile controls, engagement blocks and four new templates

Sixty-seven new items: a Safeguards group that catches mistakes before they land (a misspelt email domain, a send you can still take back, a bulk change wider than meant, hidden text in a paste, a git command that throws work away); inputs for cron schedules, repeat rules, time zones, durations, icons and saved views; tactile controls modelled on real hardware; an Engagement group with a kind streak calendar, a milestone moment and a podium; kinetic type on curves and under the pointer; objects such as a bookshelf, a click-wheel player and a foldable card; growth blocks, step-by-step infrastructure explainers, and Point of Sale, Coding Workspace, Floorplan and Timetable templates. Data Grid, Hero Globe, Form Field, Ghost Text, Status Dot, Theme Toggle and eleven more items take new optional props, and docs pages no longer scroll sideways on phones.

### Added

- **Trial Banner** `trial-banner`
  Where a free trial stands, without blocking anything: a ring that drains as the days run out, a line on which plan the workspace drops to and what it gives up, and one button to keep the plan.
- **Referral Card** `referral-card`
  A refer-a-friend program in one card: the invite link, email invites as chips, the credit earned so far and how far each friend got.
- **Live Visitors** `live-visitors`
  One tile for who is on the site right now.
- **Social Proof Toast** `social-proof-toast`
  A quiet feed of recent sign-ups, upgrades and orders for a landing, pricing or checkout page.
- **Tone Tuner** `tone-tuner`
  Steer a written reply with a few dials instead of a prompt.
- **Payment Flow** `payment-flow`
  A worked example of what happens between a shopper pressing Pay and the money landing with the seller.
- **DNS Resolution** `dns-resolution`
  How a name becomes an address, drawn as a sequence diagram.
- **Multi-Region Failover** `multi-region-failover`
  What a traffic manager does when one region breaks.
- **Model Training** `model-training`
  Supervised training explained in six steps.
- **Observability Trace** `observability-trace`
  A lesson in reading a distributed trace.
- **AI Autofill Field** `ai-autofill-field`
  A text field for a value an AI filled in, alone or as a group that fills several fields at once, with accept, dismiss and retry.
- **ASCII Motion Card** `ascii-motion-card`
  An editorial card whose cover is a live field of monospace characters.
- **Cart Fly** `cart-fly`
  Add buttons for a shop that show where the item went.
- **Lens Carousel** `lens-carousel`
  A looping strip of pictures seen through a pane of thick glass with curved side edges.
- **Turntable Viewer** `turntable-viewer`
  A product card with a picture you can turn all the way round.
- **Dot Morph Status** `dot-morph-status`
  A small status label for an assistant or a background job whose nine dots rearrange into a new figure for every phase.
- **Server Rack** `server-rack`
  Hosts as a rack you can open: each lid shows the recent metrics you pass in, and a restart runs your own handler.
- **Point of Sale** `template-point-of-sale`
  A register for a café counter: find a product or scan its SKU, build the order beside the catalog, take cash with change or split the bill.
- **Coding Workspace** `template-coding-workspace`
  A workspace for a team that ships with coding agents across several repositories, on the App Shell.
- **Floorplan Landing** `template-floorplan-landing`
  A landing page for a house rented by the week, set like an architect's sheet.
- **Timetable Landing** `template-timetable-landing`
  The marketing page of a service that runs AI agents stop by stop, set out like a railway timetable.
- **Pattern Unlock** `pattern-unlock`
  A grid of dots joined in one stroke to unlock something, with number and arrow keys and a pattern that is never read out.
- **Widget Stack** `widget-stack`
  Several small cards kept in the space of one.
- **Nearby Radar** `nearby-radar`
  Send something to a person or a device close by.
- **Swipe Back** `swipe-back`
  A detail screen you can drag back from its edge while seeing where you will land.
- **Capture Flash** `capture-flash`
  The moment a picture of the screen is taken.
- **Jiggle Grid** `jiggle-grid`
  A grid of app-style tiles with an edit mode.
- **Terminal Disintegrate** `terminal-disintegrate`
  Text-mode screens that burn into drifting embers and settle back together as the next screen.
- **Email Input** `email-input`
  An email field that reads the address back before you rely on it.
- **Two-Step Button** `two-step-button`
  An inline “are you sure?” with no dialog and no layout shift.
- **Grace Send** `grace-send`
  A Send button with a change-of-mind window before anything leaves.
- **Bulk Scope Confirm** `bulk-scope-confirm`
  Says exactly what a bulk action will touch before it runs.
- **Unsaved Changes** `unsaved-changes`
  Keeps edits from being lost on the way out.
- **AI Paste Guard** `ai-paste-guard`
  A prompt box that holds a paste carrying text the person could not see, such as white or zero-size text, hidden instructions or invisible characters.
- **Git Readback** `git-readback`
  Reads back what a destructive git command will throw away, before it runs.
- **Engine Telegraph** `engine-telegraph`
  An order dial for a few ordered states that someone else has to carry out.
- **DIP Switch** `dip-switch`
  A bank of tiny slide switches for settings that are really a number, with a binary, octal, decimal or hex readout.
- **Patch Bay** `patch-bay`
  Route sources to destinations with patch cables, many to many.
- **Take a Number** `take-a-number`
  A queue you join by pulling a paper ticket.
- **Stamp** `stamp`
  A decision made with a rubber stamp.
- **Compass** `compass`
  A liquid-damped compass as a bearing input and readout.
- **Pull Cord** `pull-cord`
  A pendant lamp that is an on/off switch.
- **Timezone Picker** `timezone-picker`
  Pick a time zone by city, region, offset (+7, GMT-5, +05:45) or name, with offsets that follow daylight saving.
- **Cron Input** `cron-input`
  A cron field that says when it will run and what is wrong while you type, in the schedule's own time zone.
- **Recurrence Editor** `recurrence-editor`
  Edit how an event repeats with plain controls, then check it as a sentence, the stored RRULE and the next dates.
- **Duration Input** `duration-input`
  A length of time in segments you type, step or write in shorthand.
- **Transfer List** `transfer-list`
  Two lists side by side for choosing a set from a longer one.
- **Icon Picker** `icon-picker`
  Choose an icon for a project, a label, a shortcut or a status.
- **Saved Views** `saved-views`
  Named views over a table, list or board.
- **Proximity Text** `proximity-text`
  A line of type whose letters grow heavier as the pointer comes near and ease back as it moves away, with your own font.
- **Text Along Path** `text-along-path`
  Type set on a curve: a wave, an arch, a ring, or any SVG path you draw.
- **Animated Underline** `animated-underline`
  Link underlines that move, in four styles: grow from the centre, slide through, redraw, or rise into a highlight.
- **Elastic Line** `elastic-line`
  A divider that behaves like a taut string.
- **Wave Reveal** `wave-reveal`
  Carries one view of a card into the next on a wave of colour.
- **New Items Pill** `new-items-pill`
  A “3 new” pill for a live feed that never moves what the reader is looking at.
- **Poll Results** `poll-results`
  A one-question poll that turns into its results where it stands; tied options show the same share.
- **Filter Grid** `filter-grid`
  Filter chips over a card grid that rearranges instead of blinking.
- **Streak Calendar** `streak-calendar`
  A streak shown kindly: this week as rings, a month grid you can page, or a year of small squares; rest days keep it going.
- **Milestone Unlocked** `milestone-unlocked`
  A celebration for a milestone someone just earned that closes in one press.
- **Leaderboard Podium** `leaderboard-podium`
  The top three of a leaderboard on a podium, read in rank order and announced once per change.
- **Bookshelf** `bookshelf`
  Books standing spine out on a shelf; open one and it turns to show its cover.
- **Click Wheel Player** `click-wheel-player`
  A pocket music player driven by a scroll wheel, from the pointer, touch or the arrow keys.
- **Foldable** `foldable`
  A folded card that opens like a book.
- **Handwriting** `handwriting`
  A word written out by an invisible pen, stroke by stroke, with dots and crosses landing last.
- **Timescale** `timescale`
  Milestones on a ruler: every period is a tick, and the periods that hold a story widen into a column of content.
- **Line Nav** `line-nav`
  A vertical list of links drawn as a ruler, with shorter ticks between entries.
- **Pill Accordion** `pill-accordion`
  A column of frosted pills that each grow into a card, one at a time.

### Changed

- **Ghost Text** `ghost-text` adds `GhostPrompt`, a message composer that suggests the rest of a prompt, and an optional `hintPlacement="inline"` that shows a clickable Tab key right after the suggestion.
- **Theme Toggle** `theme-toggle` takes an optional `appearance` (`pill`, `medallion` or `labeled`) and exports `EclipseIcon`.
- **Status Dot** `status-dot` takes optional `status`, `shape`, `showLabel`, `announce` and `size`: each state gets its own shape (a ring, a bar, a crescent, a diamond) and a label that morphs between states. Without them it renders as before.
- **Window Blinds** `window-blinds` takes `renderer="css"`: a lighter version without WebGL, with `time` and `leaves`. WebGL stays the default.
- **Segmented Control** `segmented-control` options take `title` and `ariaLabel`, for icon-only segments.
- **Data Grid** `data-grid` takes `enableColumnDrag` (drag columns, or Shift+Left/Right from the keyboard), `cellErrors` and `setCellErrors` for invalid cells, and `contextMenuItems` for your own rows in the cell menu; a paste that adds rows now undoes in one step, and the cell menu gains Paste when pasting is on.
- **Hero Globe** `hero-globe` takes `shading` and `dotFade` for a flat, unlit globe.
- **Form Field** `form-field` exports `useInlineValidation` and `FieldStatusIcon`: stay quiet while someone types, clear an error on the keystroke that fixes it, and never flag an untouched field on Tab.
- **Word Rotate** `word-rotate` takes `transition="chromatic"` and `colors`: the next word arrives through split colour channels.
- **Tool Beam** `tool-beam` takes `records` (a counter, with records changing shape as they pass the hub) and a per-tool `share` (for example one record in four).
- **Site Header** `site-header` takes `variant="pill"`: a bordered bar that narrows into a floating glass pill once the page scrolls.
- **Auth Split** `auth-split` takes `media.calm`: the quote sits on a soft wash of the page colour in the page's text colours instead of a dark scrim.
- **Tool Call Card** `tool-call-card` takes `sedEdits`: an in-place sed in a call's arguments shows as find and replace per file.
- **Voice Session** `voice-session` no longer reads out what the person said or what the agent spoke aloud; only text-only agent replies (`spoken: false`) are announced.
- **SDK Quickstart** `sdk-quickstart` takes an optional `apiKey` step: create a key in place and it fills every snippet, with a key file that wraps at phone width.
- **Upgrade Gate** `upgrade-gate` takes an optional `usage`: the gate opens on a limit with an allowance meter that says Used up in words and numbers, and after the upgrade shows how much the new plan leaves. Back to Starter in the plan switcher now keeps keyboard focus on the selected model.
- **Morphing Dialog** `morphing-dialog`: pull it down to close on touch screens, like Sheet and Drawer. On short screens it opens at the top with focus on its title.

### Fixed

- Docs pages no longer scroll sideways on phones: below 640px the header's theme and GitHub buttons move into the menu, and the Pages button and logo name compact on very narrow screens.
- **Slider** `slider`: the value bubble slides inward at either end of the range instead of overflowing the slider.
- **Popover** `popover`: a Menu, list or picker opened from inside it no longer closes it when you choose an item.
- Docs: example control rows stack under their labels on phones and scroll sideways, keeping the focused control in view, instead of squeezing segmented options into each other.
- **Data Grid** `data-grid` example: emptying the Undo or Redo history moves focus to the other button instead of dropping it.
- **Form Field** `form-field` no longer marks a composite control's group (Transfer List, Recurrence Editor) `aria-required`, which screen-reader checks report as a critical error; native fields and form roles keep it.

## 1.4.0 (2026-12-17) - Playful controls and loaders, text effects, cursor surfaces and AI product blocks

Thirty-seven new items: guarded switches, shattering and celebrating buttons, loaders that morph and fill a dot matrix, code that animates between versions, a keyboard you type on, sand and terminal text, stickers, page curls and spoilers, cursor-driven grids, ink and image trails, an agent timeline, gesture onboarding, and AI blocks for workflows, code suggestions, images, handoff to a person, dictation, cost, meeting notes, speech, TL;DRs, form filling, ticket routing, data questions, a mascot and starter prompts. Action Button, Agent Plan, Tool Call Card, Message Actions, AI Service Status, Integrations Directory, Agent Loader and Image Generation take new optional props.

### Added

- **Arming Switch** `arming-switch`
  A guarded control for an action that must never fire by accident: raise the cover, flip the lever, hold to run.
- **Charge Session** `charge-session`
  A live charging card for a vehicle, a machine or any battery, driven by your own percent and power.
- **Dot Matrix Loader** `dot-matrix-loader`
  A square of 7 by 7 dots that loads with character and ends in a check or a cross.
- **Padlock Toggle** `padlock-toggle`
  An on/off setting drawn as a padlock, for the one lock-or-unlock decision on a screen.
- **Shatter Button** `shatter-button`
  A delete that breaks the row like a pane of glass, with Undo until it is gone.
- **Skeleton Morph** `skeleton-morph`
  Placeholders that turn into the content they stood for instead of being swapped out.
- **Black Hole** `black-hole`
  A remove-and-undo transition for lists and grids: the chosen items break into tiles that wind down into a point.
- **Code Magic Move** `code-magic-move`
  Code animating from one version of a snippet to the next, words sliding to their new spots.
- **Keycap Keyboard** `keycap-keyboard`
  A board of keycaps you can type on, with the text above it.
- **Morph Loader** `morph-loader`
  A small loader drawn with four strokes that bend from one figure into another, ending in a check or a cross.
- **Sand Text** `sand-text`
  A headline made of grains on a canvas that pour in and pack each letter.
- **Typewriter Terminal** `typewriter-terminal`
  A scripted shell session that plays itself with a human typing rhythm, with pause and a scrubber.
- **Sticker Peel** `sticker-peel`
  A board of die-cut stickers you peel along a real crease and rearrange, by pointer, touch or keyboard.
- **Page Curl** `page-curl`
  A short flip book whose pages fold along a crease that follows the hand.
- **Spoiler Dust** `spoiler-dust`
  Spoilers for threads, reviews and answers: words or a picture hidden under twinkling dust until the reader reveals them.
- **Orbit Logos** `orbit-logos`
  An integrations showcase on two counter-turning rings, where you filter, read about, connect and disconnect each app.
- **Agent Timeline** `agent-timeline`
  A lead agent and its helpers laid out on one clock, replayed with a playhead and a scrubber.
- **Snap Sketch** `snap-sketch`
  A small drawing board for reviews and calls, with pressure ink, a laser and shape tidying.
- **Dot Lens** `dot-lens`
  A dot grid that swells away from the pointer like a magnifier held over it.
- **Gesture Onboarding** `gesture-onboarding`
  A first-run tour that teaches touch gestures by making people perform them.
- **Gravity Well** `gravity-well`
  A grid of tiles that sags toward the pointer like a stretched sheet with a weight on it.
- **Image Trail** `image-trail`
  Photos that drop in behind the pointer as it moves across an area.
- **Ink Fluid** `ink-fluid`
  A live fluid simulation behind your content that the pointer stirs into soft ink.
- **AI Workflow** `ai-workflow`
  A short automation in one card: a trigger, an AI step, actions and a branch, with a test run that walks the rail.
- **Code Suggestion** `code-suggestion`
  An AI's edit to one file, written into a small editor, with Accept and Reject on each change.
- **Image Studio** `image-studio`
  A text-to-image card: a prompt, a model and a shape, four variations that form out of dots, upscale, remix and save.
- **Human Handoff** `human-handoff`
  A support chat where the AI passes the customer to a person, with a brief, a place in the queue and the person joining.
- **Dictation Button** `dictation-button`
  Speech to text for a field: the mic opens into a recording pill and your words appear as you speak. The microphone is asked for only when pressed.
- **LLM Cost Calculator** `llm-cost-calculator`
  Price one workload on every model at once and see them ranked by monthly cost.
- **Meeting Summary** `meeting-summary`
  The notes an assistant leaves after a call: key points, decisions, follow-ups and open questions.
- **Speech Player** `speech-player`
  Listen to an AI reply: Listen becomes a small player in the same slot, with a bar under the word being spoken.
- **TL;DR Toggle** `tldr-toggle`
  A long read that can shrink itself into a TL;DR or takeaways, each linked back to its source paragraph.
- **Smart Form Fill** `smart-form-fill`
  A form that fills itself from text someone already has, with a confidence word per field and Undo fill.
- **Ticket Router** `ticket-router`
  A live triage card that sends inbound messages to team rows, with a shelf for the ones a person should read.
- **Ask Your Data** `ask-your-data`
  A question box that answers with a chart, showing the SQL it wrote and the query it ran.
- **AI Mascot** `ai-mascot`
  A small character that tells people what the assistant is up to: a potted sprout, an owl or a pixel slime.
- **Starter Prompts** `starter-prompts`
  The first screen of an AI chat: a greeting, ideas sorted into tabs and a message box.

### Changed

- **Agent Loader** `agent-loader` takes `mark="spark"`: one four-point star whose motion changes with each phase.
- **Image Generation** `image-generation` takes an optional `reveal`: each tile starts as a blur of its own colours and sharpens from the top as progress rises.
- **AI Service Status** `ai-service-status` takes optional `refresh` (a countdown to the next check, Check now, and a failed check keeps the last results) and `latencyInRow`.
- **Integrations Directory** `integrations-directory` takes an optional `progress` that runs the connection on the card itself, with Cancel and Try again; `onConnect` receives an optional `{ signal, report }`.
- **Message Actions** `message-actions` takes optional `praise`, `thanks` and `thanksMs`, and `onFeedback` may return a promise (a spinner, then an error with Try again) and receives an AbortSignal. Escape and Cancel now return focus to the thumb, a keyboard press on a thumb moves focus to the first reason, and Cmd/Ctrl+Enter sends.
- **Agent Plan** `agent-plan` takes an optional `onStepsChange` that makes a proposed plan editable: rename, reorder by drag or arrow keys, remove and add steps. Focus now moves to the header when Approve plan goes away.
- **Tool Call Card** `tool-call-card` can ask for approval in place: `approval` on a card, `approvals` on a group, and `onDecision` for Approve or Deny. Without them it behaves as before.
- **Action Button** `action-button` takes optional `celebrate` (a confetti burst from its edges on success; needs `confetti`) and `failedLabel` (shown before it goes back). Without them it behaves as before.

## 1.3.0 (2026-12-17) - Analytics and maps, AI and agent blocks, marketing sections, galleries and eight app templates

Eighty-six new items and eight templates: analytics charts and explorable maps, AI explainers and product blocks, agent runs and evals, scroll-driven marketing sections, cards, sheets and galleries you drag and throw, pickers on reels and dials, a voice recorder, and whole apps for a calendar, a team directory, a support inbox, invoicing, a product catalog, help articles, trading and site analytics. Radar Chart, Sankey Chart, Feature Voting, Event Calendar, Goal Rings and Lightbox learn new tricks.

### Added

- **Budget Variance** `budget-variance`
  Planned against actual operating spend, department by department, as bullet charts on one shared scale with a tolerance band.
- **Small Multiples** `small-multiples`
  A grid of small line charts, one per product, region or plan, built to be read as one chart.
- **Horizon Chart** `horizon-chart`
  Many daily series stacked as thin rows, each folded into bands of rising strength: one hue for above its baseline, another for below.
- **Line Replay** `line-replay`
  A line chart you watch like a recording.
- **Connected Scatter** `connected-scatter`
  Two measures that move together over time, such as acquisition cost against lifetime value, as one path of months on a single plot.
- **Choropleth Explorer** `choropleth-explorer`
  A map of areas coloured by a figure in clear steps, with zoom into regions and a ranked list beside it.
- **Agent Loop** `agent-loop`
  A diagram of what a tool-using agent actually does between your request and its answer.
- **Reasoning Tree** `reasoning-tree`
  Shows a model exploring several lines of thought before settling on one.
- **Mixture of Experts** `mixture-of-experts`
  A close-up of one sparse layer deciding who works on each word.
- **Speculative Decoding** `speculative-decoding`
  Explains the trick that lets a large model reply faster by borrowing a small one.
- **Prompt Cache** `prompt-cache`
  A worked example of why keeping the start of a prompt identical pays off.
- **Race Bar Chart** `race-bar-chart`
  A ranking played through time.
- **Sunburst** `sunburst`
  A hierarchy drawn as rings around a centre.
- **Chord Diagram** `chord-diagram`
  Two-way flows between a handful of groups as ribbons inside a ring.
- **Beeswarm** `beeswarm`
  Every item as its own dot on one axis, packed so no two overlap, optionally split into rows by an attribute.
- **Realtime Stream** `realtime-stream`
  One live measure as a line that scrolls continuously on a canvas.
- **KPI Drilldown** `kpi-drilldown`
  Headline metrics as cards that open in place into a chart, a comparison with the span before and a breakdown table.
- **MRR Waterfall** `mrr-waterfall`
  Recurring revenue walked from the opening figure of a period to the closing one, with the accounts behind each step.
- **Revenue Explorer** `revenue-explorer`
  Monthly recurring revenue taken apart: new and expansion stacked above zero, what was lost below it.
- **Usage Forecast** `usage-forecast`
  How much of a metered allowance this cycle has used, and where the current rate takes it by the close.
- **Retention Explorer** `retention-explorer`
  Signup cohorts read two ways from one dataset: a shaded grid and retention curves with a size-weighted mean.
- **Journey Flow** `journey-flow`
  Where people go between the steps of a funnel, as a Sankey from the first visit to an outcome.
- **AI Feature Launch** `ai-feature-launch`
  The card people see the first time they open your product after an AI feature ships.
- **AI Search Bar** `ai-search-bar`
  Search and a short answer in one card.
- **AI Setup Wizard** `ai-setup-wizard`
  One card that takes an admin from nothing to a working assistant in three steps.
- **Call Insights** `call-insights`
  Everything a seller or their manager needs from a recorded call, on one card.
- **Lead Scoring** `lead-scoring`
  A short queue of new leads with the best fits on top.
- **Catch Up** `catch-up`
  The card someone sees after a few days off.
- **Model Switcher** `model-switcher`
  A small pill that says which model will answer and how hard it thinks.
- **AI Inline Edit** `ai-inline-edit`
  A plain writing surface where AI edits happen inside the text instead of in a chat.
- **AI Side Panel** `ai-side-panel`
  An assistant that sits beside a document and can both read it and change it.
- **Research Run** `research-run`
  A research thread you can watch work.
- **Prompt Studio** `prompt-studio`
  A single card for the person who owns the prompt behind one AI feature.
- **Agent Run** `agent-run`
  One coding agent working through one task, in a single card.
- **Agent Tasks** `agent-tasks`
  Where people hand coding jobs to background agents and come back for the results.
- **Agent Orchestrator** `agent-orchestrator`
  A lead model breaks a goal into subtasks, sends each one to a worker lane and folds what comes back into a single summary.
- **Eval Run** `eval-run`
  Grade the next release of an LLM feature across its eval suite and compare it with the version before, in one card.
- **Knowledge Base** `knowledge-base`
  The admin card behind a retrieval assistant.
- **Agent Gallery** `agent-gallery`
  A catalog of ready-made AI agents that people can install right from the card.
- **Onboarding Illustration** `onboarding-illustration`
  A small welcome card for someone's first minutes in a product: a line drawing on top, then a step count, a title and one sentence.
- **Onboarding Survey** `onboarding-survey`
  A few questions asked right after sign-up, one per step.
- **Settings Command** `settings-command`
  A settings screen for a product with many options, where nobody has to remember which page a setting lives on.
- **Usage Billing** `usage-billing`
  The billing page of a product priced by usage.
- **Spend Alert** `spend-alert`
  One budget alert for metered spend, set up in a single card.
- **Webhook Tester** `webhook-tester`
  A bench for one webhook endpoint.
- **Seat Manager** `seat-manager`
  The seats section of a per-seat billing page in one card.
- **Profile Page** `profile-page`
  One person's page inside your product.
- **Code Review** `code-review`
  The reviewer's side of a pull request, built for your own developer tool.
- **Delivery Tracker** `delivery-tracker`
  One order on its way, in a card for the order status page.
- **Media Player** `media-player`
  A card that plays a short list of audio tracks itself.
- **Support Widget** `support-widget`
  One help entry point in the corner of an app: guides, search and a chat with your team.
- **Wallet Card** `wallet-card`
  An account split into pots, in one compact card.
- **Goal Tracker** `goal-tracker`
  One team's goals for a cycle in a card, with check-ins made in place.
- **Release Readiness** `release-readiness`
  The gate in front of a staged rollout: machine checks and people's sign-offs.
- **Task Breakdown** `task-breakdown`
  Turn one sentence of goal into a plan you can file.
- **Smart Scheduler** `smart-scheduler`
  Choosing a meeting time, in one card.
- **Logo Field** `logo-field`
  Customer marks on a wall that reacts to the hand.
- **Hero Aurora** `hero-aurora`
  An opening screen that lets the product show off: climbing light behind the heading and a frosted app window.
- **Spotlight Grid** `spotlight-grid`
  Feature cards that invite a try, each with a live preview that opens into the working version.
- **Scroll Story** `scroll-story`
  A features section that reads like a short walkthrough, its product card scrubbed by the scroll.
- **Zoom Into UI** `zoom-into-ui`
  Scrolling pushes a camera deeper into a product screen in steps.
- **Footer Marquee** `footer-marquee`
  A marketing footer that ends with the brand name running past at display size.
- **Manifesto Scroll** `manifesto-scroll`
  A short manifesto set large on a pinned stage and read by scrolling.
- **Offices Map** `offices-map`
  A team's offices on a dotted world, lit where it is daytime now and dim where it is night.
- **Seat Map** `seat-map`
  Pick exact seats for a show from a plan drawn out of seat coordinates, then hold them while you pay.
- **Calendar App** `template-calendar-app`
  A whole calendar app: Day, Week, Agenda and Month views, teammates' calendars, invitations answered on the grid, RSVPs and booking pages.
- **Team Directory** `template-team-directory`
  An internal people directory for a company spread over time zones: hub clocks, who is on shift, profiles, reporting lines and leave.
- **Support Inbox** `template-support-inbox`
  A shared inbox for a customer care team: views, triage, a conversation with replies and notes, and a live chat.
- **Invoice Editor** `template-invoice-editor`
  Invoicing for a small business: invoices grouped by where they stand, and an editor with line items, tax and sending.
- **Product Catalog** `template-product-catalog`
  The products area of a small shop's admin: collections, status filters, bulk actions and a product page.
- **Help Articles** `template-help-articles`
  Where a support team writes and looks after its help center: collections, statuses and an article editor.
- **Trading Desk** `template-trading-desk`
  A paper-trading screen with prices that tick while it is on screen: watchlist, chart, order ticket and holdings.
- **Site Analytics** `template-site-analytics`
  A web analytics screen for a small shop with two sites: KPI tabs over one zoomable chart, live visitors, pages and sources.
- **Revenue Globe** `revenue-globe`
  Orders fly home across a dotted globe, with a timeline of the day you can scrub or play back.
- **Exploded View** `exploded-view`
  A product screen taken apart by scrolling into labelled layers in depth.
- **Layout Morph** `layout-morph`
  The same cards, six ways to lay them out, with every card flying to its new place.
- **Customer Galaxy** `customer-galaxy`
  Your whole customer base on one canvas, sized by spend and coloured by its trend.
- **Semantic Zoom** `semantic-zoom`
  A plan of a place that you explore by flying into it, showing more detail the closer you get.
- **Holo Card** `holo-card`
  A member card that tilts toward the pointer under a foil and flips to its back.
- **Card Mirror Form** `card-mirror-form`
  A payment form with a drawn card that copies what you type and turns over for the security code.
- **Wallet Stack** `wallet-stack`
  A stack of cards you fan, cycle by drag or keys, and open into a balance and recent activity.
- **Control Center** `control-center`
  Quick settings in tiles that open into sheets, with a dial and level bars.
- **Link Unfurl** `link-unfurl`
  A message composer that turns a pasted address into a link preview you can fold or remove.
- **Sheet Stack** `sheet-stack`
  Nested sheets that stack with depth, close by dragging down and hand focus back level by level.
- **Date Reel** `date-reel`
  Pick a moment on turning reels, like setting an alarm on a phone.
- **Time Dial** `time-dial`
  Find a time that works across cities by turning one 24-hour dial.
- **Booking Pill** `booking-pill`
  A whole reservation in one floating pill that reshapes for each step.
- **Voice Recorder** `voice-recorder`
  A thread of voice notes with a composer that records real audio, asking for the microphone only when you press record.
- **Cover Flow** `cover-flow`
  A rail of pictures seen in depth that you drag, throw or step with keys.
- **Folder Stack** `folder-stack`
  A folder with its photos showing over its edge that drops open on hover or press.
- **Photo Grid** `photo-grid`
  A photo library you zoom through a few column counts, with a viewer, favourites and a filmstrip.
- **Infinite Moodboard** `infinite-moodboard`
  A board of photos that never runs out in any direction, dragged and thrown.
- **Product Gallery** `product-gallery`
  The photo and picker half of a product page: swipe, a magnifying lens, colours, sizes and a full-screen viewer.
- **Gradient Mesh** `gradient-mesh`
  An editor for soft mesh backgrounds, with Copy CSS and Save PNG.

### Changed

- **Auth card** `auth-card` has a `password` mode (email first, then a password step headed by the account's name), and the magic-link step folds its envelope shut once sent (needs `motion`). Its page layout adds an immersive variant: a frosted card over a full-bleed backdrop.
- **Auth split** `auth-split` has an email-first password example.
- **Agent Health** `agent-health` takes an optional `mark` (a logo or glyph before the name) and a 90-day period, and has a new Customer account example.
- **Radar Chart** `radar-chart`: shapes unfold on first view and morph when a profile, its values or the scale change; `activeAxis` / `onActiveAxisChange` sync the axis being read with another view.
- **Sankey Chart** `sankey-chart`: `trace="share"` fills each ribbon with the part that passed through the focused node, optional drifting particles with a Flow toggle, and new data morphs every node and ribbon.
- **Lightbox** `lightbox`: `LightboxGallery` takes `layout="masonry"`, and `Lightbox` takes `gestures` (swipe, pull down to close, pinch to zoom) and `getOrigin` (the image grows from its tile and flies back). Without them it behaves as before.
- **Goal Rings** `goal-rings` takes optional `days`, `day`, `defaultDay` and `onDayChange`: a row of small rings that switches the card between days, with a new Day picker example.
- **Event Calendar** `event-calendar` takes an optional `tentative` flag per event: a dashed outline, and screen readers hear "not answered yet".
- **Feature Voting** `feature-voting` takes optional `statusFilter` (status tabs with counts), `areas` (an area picker for new ideas) and `thread` with `onReply` and `currentUser` (comment threads opened in place), with a new filters-and-threads example. Without them it behaves as before.
- New default labels and demo data in Model Card, Enrich Column, AI Translate, Avatar Upload, Morph Nav and Prize Wheel (for example Model Card's "Copy id", Enrich Column's "Refresh column", Avatar Upload's "5 MB max · PNG, JPG or WebP" hint, Morph Nav's "Book a demo"). Pass your own strings to keep the old wording.

### Fixed

- **Radar Chart** and **Sankey Chart** no longer stay blank after showing their empty state.
- **Feature Voting**: the idea field no longer collapses to a thin bar on phones.
- **Event Calendar**: moving an event with the keyboard (Space, arrow keys, Enter) is no longer thrown away when you press Enter.
- `SwapText` (motion helpers in `some-uiux-core`): layout classes such as `flex`, `grid` or `hidden` on the element now win over its default `inline-block` after the text changes.

## 1.2.0 (2026-12-16) - Charts, special inputs, morphing actions, glass and AI cards

Sixty-three new items: six charts, inputs for numbers, money and shortcuts, selects and sliders that move with springs, buttons that morph into confirmations, a glass set, docks and tab bars, playful prize and ticket pieces, and AI cards that translate, explain a metric, compare models and enrich a table. Toast, Scroller, Text Clamp and Choice Cards learn new tricks.

### Added

- **Streamgraph** `streamgraph`
  Layers stacked on a flowing baseline, for how a mix of parts changes over time.
- **Brush chart** `brush-chart`
  A long, dense time series with an overview strip under it.
- **Waffle chart** `waffle-chart`
  A unit chart where every cell is one share of the whole: ten by ten, one cell per percent.
- **Slope chart** `slope-chart`
  Before and after on two axes: each item is a line from its first value to its second, so both the change and the new order read at a glance.
- **Ridgeline** `ridgeline`
  Overlapping distributions, one smoothed ridge per group on a shared axis, so many shapes compare at once.
- **Treemap** `treemap`
  A squarified treemap of a hierarchy, such as revenue by region, country and plan.
- **Scrub Input** `scrub-input`
  A compact number field for inspectors: drag the label sideways to scrub, or click in and type an exact value, arithmetic such as 12*2 or a value with a unit such as 50%.
- **Money Input** `money-input`
  A large field for an amount of money.
- **Shortcut Recorder** `shortcut-recorder`
  A settings field that records a keyboard shortcut.
- **Inline Edit** `inline-edit`
  Rename in place when the save goes to a server and can fail.
- **Form Field** `form-field`
  Wraps any control with a label, a required or optional marker, a hint and a character count.
- **Expanding Search** `expanding-search`
  A search that waits as an icon button in a header or toolbar.
- **Morph Select** `morph-select`
  A single-choice select whose trigger grows into the list in place.
- **Chip Group** `chip-group`
  Filter chips for facets people toggle often: topics, statuses, languages.
- **Billing Toggle** `billing-toggle`
  A monthly and yearly switch for a pricing page.
- **Multi Select** `multi-select`
  Pick several values while the field stays one readable line.
- **Elastic Slider** `elastic-slider`
  A single value slider made of something that gives.
- **Ruler Slider** `ruler-slider`
  A precise value input shaped like a tape measure.
- **Range Histogram Slider** `range-histogram-slider`
  A two thumb range over a histogram of the data it filters.
- **Wave Text** `wave-text`
  Letters that ride a springy travelling wave.
- **Slot Text** `slot-text`
  Text and numbers that spin into their new value like slot machine reels.
- **In-View Title** `in-view-title`
  A section title that reveals itself once it scrolls into view.
- **Confirm Morph** `confirm-morph`
  A destructive button that asks in place: it morphs into a one-line question with Cancel and Confirm, then a spinner, then the result with Undo, or the error with Retry.
- **Icon Morph** `icon-morph`
  Two-state icons that morph instead of swapping: menu to close, play to pause, plus to check, copy to check, sun to moon, a turning chevron, a bell that rings on and a heart that bursts when liked.
- **Action Swap** `action-swap`
  A button whose label is the state it is in, morphing to the next state on press: Follow to Following, Add to library to Saved, Send invite to Sent.
- **Copy Button** `copy-button`
  Copy a value with confirmation in place: the copy glyph gives way to a drawn check and the label to Copied, without the button changing width.
- **Button Group** `button-group`
  Related actions joined into one surface with hairline dividers: one soft highlight glides between segments, the pressed segment answers in place, a label can change (Share to Copied) without resizing, a chevron opens more actions, and labels fold into their icons when the row runs out of room.
- **Floating Button Group** `floating-button-group`
  A toolbar of separate soft buttons in a quiet or raised tray: one shared highlight morphs from button to button as the pointer or arrow keys move, sinks while pressed and fades when the pointer leaves.
- **Expanding Button Group** `expanding-button-group`
  A compact pill of icon buttons where one action always shows its label: the one you point at or focus takes the label over while its neighbours slide aside, and an action can confirm in place with a drawn check and a past-tense word.
- **Swipe Actions** `swipe-actions`
  A list whose rows reveal actions on a horizontal swipe, the way a mail inbox does: the row follows the finger with a rubber band past its last stop, a release or a flick opens or closes it, and a long swipe commits the outermost action.
- **Tree Table** `tree-table`
  A table whose rows nest.
- **Expandable Card** `expandable-card`
  One summary card that opens its details in place.
- **Plan Comparison** `plan-comparison`
  Your plans side by side in one table that people choose in.
- **Comparison Table** `comparison-table`
  An us-versus-them table for an alternatives page or the foot of pricing.
- **Quantity Morph** `quantity-morph`
  A pill that reads Add until the first tap, then opens into a − count + stepper while the + stays exactly where it was.
- **Lens Range** `lens-range`
  Pick a low and a high value on a comb of fine ticks.
- **Window Range** `window-range`
  A frame laid over an area chart for picking a stretch of time.
- **Avatar Upload** `avatar-upload`
  Swap a profile picture without leaving the page or opening a dialog.
- **Confirm Popover** `confirm-popover`
  Ask before something irreversible without leaving the spot: the pressed button swells into a small card that spells out what will be lost, can ask for the resource's name to be typed, and turns its Confirm button into a progress meter.
- **Share Access** `share-access`
  Decide who may open one file, board or project, and how much they may do.
- **TOC Progress** `toc-progress`
  Contents for long articles that double as a progress meter.
- **Presence Stack** `presence-stack`
  A row of overlapping faces for whoever has the page open.
- **Undo Toast** `undo-toast`
  A list where archiving or deleting is one click with a way back.
- **Metric Ticker** `metric-ticker`
  One row of live numbers above a dashboard.
- **Split Bar** `split-bar`
  One bar that always adds up to 100%, split into shares.
- **Tool Dock** `tool-dock`
  A floating bar of tools that stay chosen, like the pointer, pen and shapes of a canvas editor.
- **Action Morph** `action-morph`
  A floating create button that grows as one surface into a short menu of create actions, then into a small composer for the one you picked, and folds back into the button with a drawn check once your save lands.
- **Orbit Menu** `orbit-menu`
  A round button whose actions swing out along an arc.
- **Liquid Tab Bar** `liquid-tab-bar`
  An icon bar for switching between the few top-level areas of an app.
- **Morph Nav** `morph-nav`
  A site navigation bar drawn as one continuous surface.
- **Glass Menu** `glass-menu`
  An action menu for things that sit over a photo or a colourful canvas.
- **Glass Segmented** `glass-segmented`
  A segmented control made for photos, maps and charts.
- **Glass Tab Bar** `glass-tabbar`
  A floating glass tab bar for the top-level sections of a phone app, with an optional round action beside it.
- **Glass Card** `glass-card`
  A photo card for one featured person, place or product, with a glass panel along its foot.
- **AI Translate** `ai-translate`
  A message card that translates itself when the reader asks.
- **Model Card** `model-card`
  The detail card for one AI model: what it takes in, how much it holds, what it costs per million tokens and how it scores against close rivals.
- **Enrich Column** `enrich-column`
  An AI column for a table of accounts, leads or tickets.
- **Prize Wheel** `prize-wheel`
  A spinning prize wheel for loyalty perks, raffles and giveaways.
- **Ticket Tear** `ticket-tear`
  A portrait ticket with a perforated stub along its foot.
- **Stretch Refresh** `stretch-refresh`
  A scrolling list with pull-to-refresh.
- **AI Insight Card** `ai-insight-card`
  A metric card that answers "why did this move?" without leaving the dashboard.
- **Domain Verify** `domain-verify`
  The custom domain step of a settings page in one card.
- **Feature Voting** `feature-voting`
  A public ideas board for your product.

### Changed

- **Toast** `toast`
  `toast()` returns an id, with `toast.update()` and `toast.dismiss()`; a loading tone; `position`, `limit` and an Alt+T `hotkey` on the provider; every timer pauses while the stack is hovered, focused or dragged, or the tab is hidden.
- **Scroller** `scroller`
  Optional thin overlay scrollbars you can drag (`overlayScrollbars`, `hideDelay`), wheel-to-horizontal, and arrow buttons that keep a clear strip under them.
- **Text Clamp** `text-clamp`
  Show more and Show less glide open and closed (`animate`, on by default), and a link focused inside the cut part opens the text.
- **Choice Cards** `choice-cards`
  `glide` moves one selection ring from card to card, `metaPosition="footer"` lines prices up under the text, and options take a `disabledReason`.

## 1.1.0 (2026-12-14) - Items that build under Next.js 16 defaults, a fuller admin, link previews

Items no longer read the clock or randomness while rendering, so they build in a fresh `create-next-app` project, which now turns on `cacheComponents`. The docs site gets a sitemap, robots.txt and link previews, and its admin console grows from three tabs to seven.

### Fixed

- **Render-pure items**: about 70 items, including Agent Plan, the Approve a tool call flow, Event Calendar, Calendar, Date Picker, Conversation List and Tool Call Card, read `Date.now()`, `new Date()` or `Math.random()` after mount instead of during render. Relative times and countdowns fill in right after the first paint; a `now` prop still sets them during render.
- **Rich Editor** `rich-editor` and **Prompt Editor** `prompt-editor`: the editor is created in the browser only, so server rendering no longer calls the editor's own random ids.
- **Docs install command**: copying the command by hand no longer carries invisible line-break characters into the URL.
- **Email sign-in**: the button on the emailed confirm page works in every browser again.

### Changed

- **Docs site**: a sitemap, robots.txt and link-preview images for every page; the "Works with" cards show a picture for items without examples; two broken links fixed.
- **Admin**: Overview with 7/30/90-day ranges, a funnel and copies by kind; a user drawer with sessions, activity and timed bans; Items with catalog coverage; Repo, Audit log and System tabs.

## 1.0.0 (2026-12-14) - Open source: every item free under MIT

The whole kit is now open source under the MIT licence: every component, block, template and flow installs from the public registry, with no tiers and no licence keys.

### Changed

- **One kit**: every item installs with `npx shadcn@latest add https://someuiux.ventrarocket.vn/r/<item>.json`; items with tier names in their slug were renamed (`now-playing-mix`, `json-inspector-diff`, the expense insight and schedule assistant parts).
- **Docs site**: Sponsor and Wallpapers pages, sign-in with Google, GitHub or email to copy code on the site (installing with the CLI stays open), an account page, and Flows, Wallpapers and Sponsor in the search palette.

### Fixed

- **Command Menu** `command-menu`
  The list is no longer announced as an empty listbox when a search has no results.

## 0.14.0 (2026-12-13) - Agent CLI, flows, new backgrounds and blocks, agent skills

New components, backgrounds, marketing and checkout blocks, an Agent CLI block with themes of its own, voice, office and editor blocks, landing templates, two app suites and the first flows, plus agent skills you install with the shadcn CLI; 142 existing items were refreshed.

### Added

- **Agent CLI** `agent-cli`
  A coding agent's terminal session, replayed from a script of run events or shown still: the prompt typed in, thinking, tool calls with folded output and inline diffs, a todo list, a numbered permission prompt, a status line and a slash menu, in five themes of its own (Neutral, Plum, Mono, Tide, Ember). Its parts build your own screen.
- **Agent skills** `skills`
  Eleven skills that teach coding agents to build with the kit (choosing components, agent run views, chat, voice, evals, theming, motion, shaders, landing pages, accessibility), installed into `.claude/skills` and `.agents/skills` with `npx shadcn add`; the Skills & MCP page sets up the shadcn MCP server for this registry.
- **ASCII Field** `ascii-field`
  A monospace glyph field that gathers and brightens around the pointer.
- **Contours** `contours`
  Slow topographic height lines with heavier index lines.
- **Dot Ripple** `dot-ripple`
  A dot grid stirred by crossing ripples; the pointer adds one, and with `pulse` a click or tap sends a ring out.
- **Halftone Drift** `halftone-drift`
  A rotated halftone screen with light and shade drifting through it.
- **Leaf Shadow** `leaf-shadow`
  Dappled canopy light over five surfaces, with pointer breeze and click gusts (WebGL2, Canvas 2D fallback).
- **Water Caustics** `water-caustics`
  Light through shallow water over four beds, with click ripples (WebGL2, WebGL1 and Canvas 2D fallbacks).
- **Window Blinds** `window-blinds`
  Sun through tilting slats on a plaster wall, with dust and click breezes.
- **Dither Wave** `dither-wave`
  A dithered wave band for headers and footers.
- **Pixel Wave** `pixel-wave`
  A field of pixels that ripple in waves of tone.
- **Team Switcher** `team-switcher`
  Switch workspace or team from a sidebar or a top bar, with search, plans and a create row.
- **Card Input** `card-input`
  A card number, expiry and CVC field with network detection and checks.
- **Clarify Choice** `clarify-choice`
  The card an agent shows when it found several matches and asks which one.
- **Countdown** `countdown`
  A countdown to a date with rolling digits.
- **Effort Control** `effort-control`
  How hard the model should think, as a stepped track.
- **File Result** `file-result`
  The file an agent made, as a chat card with preview and actions.
- **Issue Chip** `issue-chip`
  An issue's status, priority and id as one compact chip.
- **Marked Heading** `marked-heading`
  A heading with a hand-drawn mark under one phrase.
- **Pill Picker** `pill-picker`
  Property pills that open a searchable picker.
- **Related Links** `related-links`
  A short list of related pages with titles and descriptions.
- **Resolve Entrance** `resolve-entrance`
  Content that resolves in from noise when it enters.
- **Role Picker** `role-picker`
  Pick a role with what it can do, from shared permission data.
- **Scroll Stage** `scroll-stage`
  A hook that turns scroll through a section into stage progress.
- **Social Post** `social-post`
  A post card for any network: author, text, media and counts.
- **Uploader** `uploader`
  Files that upload with progress, retry and remove.
- **Permission Request** `permission-request`
  The card an agent shows mid run before it runs a command: risk, diff, budget and deadline.
- **Weather Card** `weather-card`
  A 5-day forecast with cross-fading skies and Celsius or Fahrenheit.
- **Footer Bento** `footer-bento`
  A two-row bento footer with a statement, newsletter, link columns, latest release and a 30-day uptime strip.
- **Inline Object Headline** `inline-object-headline`
  A display headline with small pictures between its words.
- **Release Path** `release-path`
  A year of releases on one line that draws itself as you scroll.
- **Reply Wall** `reply-wall`
  Posts about you as drifting columns of Social Post cards.
- **Typed Search Demo** `typed-search-demo`
  Sample searches that type themselves, then a real filter once the visitor focuses the field.
- **Use Case Rail** `use-case-rail`
  A row of chips that steps through use cases and drives one panel.
- **Onboarding Steps** `onboarding-steps`
  A first-run card that completes task by task.
- **Payment Form** `payment-form`
  A checkout pay step with card-network detection, processing and declines that keep what was typed.
- **Receipt Card** `receipt-card`
  The bill after payment, with download and resend.
- **Order Summary** `order-summary`
  Order lines, a promo code your server checks, discount, tax and the total due.
- **Funnel Chart** `funnel-chart`
  Steps on one scale with conversion, the count lost and the largest drop marked.
- **Catalogue Landing** `template-catalogue-landing`
  A card catalogue of a team's decisions on a photographed cabinet: ask the cabinet, turn a card over, pull a drawer, watch an agent cite the same cards.
- **Browser Agent Landing** `template-browser-agent-landing`
  A playable page for a browser agent: a cursor fills in an order, a scrubbable trace, a spend approval and an allow list the hero obeys.
- **Frontdesk Landing** `template-frontdesk-landing`
  An AI receptionist page where the trade you pick follows the call into a booking, a day and a review reply.
- **Approve a tool call flow** `flow-approve-a-tool-call`
  The first flows: a journey of kit blocks, one example per step, on the new /flows pages.
- **Book a meeting flow** `flow-book-a-meeting`
  Pick a slot, confirm, see it in the agenda.
- **Cancel an idle subscription flow** `flow-cancel-an-idle-subscription`
  Spot an unused subscription, confirm and see the saving.
- **Sign up and set up flow** `flow-sign-up-and-set-up`
  Sign up, verify and finish first-run setup.
- **Voice Dots** `voice-dots`
- **Voice Bar** `voice-bar`
- **Redacted Text** `redacted-text`
- **Agent Badge** `agent-badge`
- **Deploy Run** `deploy-run`
- **Activity Graph** `activity-graph`
- **Live Activity Pills** `live-activity-pills`
- **Response Stats** `response-stats`
- **Agent Office** `agent-office`
- **Office Walkthrough** `office-walkthrough`
- **Run Replay Stage** `run-replay-stage`
- **Rich Editor** `rich-editor`
- **Issue Composer** `issue-composer`
- **Diagram Viewer** `diagram-viewer`
- **Milestone Track** `milestone-track`
- **Permission Matrix** `permission-matrix`
- **Member Roles Table** `member-roles-table`
- **Dither Pie Chart** `dither-pie-chart`
- **Stream Funnel** `stream-funnel`
- **Hero Atmospheric** `hero-atmospheric`
- **Phone Scroll Story** `phone-scroll-story`
- **Meadow Journal Landing** `template-meadow-landing`
- **Agent Badge Landing** `template-agent-badge-landing`
- **Aurora Inference Landing** `template-aurora-landing`
- **Analyst Archive Landing** `template-casebook-landing`
- **SaaS CRM Landing** `template-saas-crm-landing`
- **Agent Office Landing** `template-ninefive-landing`
- **Botanical Studio Landing** `template-botanical-landing`
- **Signalpost Landing** `template-signalpost-landing`
- **Phone App Landing** `template-pocket-landing`
- **Cooking App Landing** `template-kitchen-landing`
- **Platform Landing** `template-platform-landing`
- **Finance Overview** `template-finance-overview`
- **Growth Activation** `template-growth-activation`
- **Agent Home** `template-agent-home`
- **Workspace Overview** `template-workspace-overview`
- **Revenue Dashboard** `template-revenue-dashboard`
- **Customers** `template-customers`
- **Invoices** `template-invoices`
- **AI Workspace** `template-ai-workspace`
- **Commerce App** `template-commerce-app`
- **Projects App** `template-projects-app`
- **Scan a receipt flow** `flow-scan-a-receipt`
- **Review a finished run flow** `flow-review-a-finished-run`
- **Approve an expense report flow** `flow-approve-an-expense-report`
- **Act on a budget alert flow** `flow-act-on-a-budget-alert`
- **Find a time across zones flow** `flow-find-a-time-across-zones`
- **Morning brief flow** `flow-morning-brief`
- **Connect your agent flow** `flow-connect-your-agent`
- **Upgrade a plan flow** `flow-upgrade-a-plan`
- **Buy a plan flow** `flow-buy-a-plan`
- **Qualify a lead flow** `flow-qualify-a-lead`
- **Import contacts flow** `flow-import-contacts`

### Changed

- **Docs site home**: the hero runs on Dot Ripple, which follows the pointer and answers clicks and taps.
- **Wallpapers** page (/wallpapers): 12 dithered wallpapers for desktop and phone, drawn in your browser at full size, plus a maker (pattern, palette, dither, dots, any size) whose settings are kept in a shareable link.
- **Device Frame** `device-frame`
  Device Frame and the Analytics, Desktop App, Meeting Notes and Studio landing templates were rebuilt with our fixes.
- **Aurora** `aurora`
  Cinematic curtains over a night sky are the new default; the colour fields stay as `variant="fields"`.
- **Site Header** `site-header`
  One shared panel that springs between items, links that fold under More, a wave variant, badges and a sliding underline.
- **Site Footer** `site-footer`
  A wave variant with a closing line.
- **Toast** `toast`
  A stack that spreads on hover and swipes away, still usable inside open dialogs.
- **Filter Chips** `filter-chips`
  Operators, match all or any, query values, URL params and `matchesFilter`.
- **Secret Field** `secret-field`
  Fetch a key on reveal, `MaskedSecret`, and a status line when copy is blocked; the API key and license settings use it.
- **Comment** `comment`
  Rebuilt as `CommentThread`, `CommentItem` and `CommentComposer`, with edit and delete that can fail safely, attachments and resolve notes.
- **Emoji Picker** `emoji-picker`
  About 1,900 emoji loaded on demand, shortcodes and a keyboard grid.
- **Heading Mark** `heading-mark`
  One mark per `HeadingMark`; groups are `HeadingMarkGroup`.
- **Motion and craft**: springs, odometer digits and glide curves across menus, popovers and folds; carousel autoplay, data table totals, chat composer emoji and actions, logo cloud turns, agent graph who-touched-what, gated agent plan steps, avatar group tooltips and tooltip arrows.
- **Docs site**: a Flows section with a sheet of journeys and one page per flow, and a Project apps category; the gallery shows every flow step as a picture.
- **Refreshed pages**: Slide to Run, Context Compactor, Grounded Answer, Kanban Board, Inspect, Showcase Stage, Dither charts and more; Hold Button Matrix, Scrub Slider, Thinking Indicator Matrix; Order Card and Funnel Flow keep their richer components.

### Fixed

- **Flows**: the flow viewer's caption says Phone when the step is laid out at phone width.
- **WebGL backgrounds**: Leaf Shadow, Water Caustics and Window Blinds draw with Canvas 2D when the browser renders WebGL in software, instead of freezing the page.

## 0.13.0 (2026-12-13) - Shaders, 3D-lite and motion; a faster, easier docs site

15 new items: a shared WebGL2 shader mount and the shader backgrounds built on it, a dotted hero globe, an icon cloud, extruded 3D type, an activity terrain, and scroll and text effects. None of them adds an npm dependency. They were rebuilt from open-source designs (credited in THIRD_PARTY_NOTICES.md) to the kit's tokens, motion and accessibility rules. The docs site was reworked page by page.

### Added

- **Shader Canvas** `shader-canvas`
  One WebGL2 mount for fragment shaders: give it GLSL and uniforms, and it sizes the canvas with a capped pixel ratio, passes theme colours as uniforms, pauses offscreen and in hidden tabs, holds a still frame with reduced motion, rebuilds after a lost GPU context and falls back to CSS without WebGL2.
- **Mesh Gradient** `mesh-gradient`
  A flowing mesh of up to ten colour spots drawn on the GPU, with wave distortion, swirl and optional grain; theme colours mixed into the page background so copy stays readable.
- **Grain Gradient** `grain-gradient`
  A grainy, print-like gradient in seven animated forms (wave, dots, truchet, corners, ripple, blob, sphere), cut into soft or hard colour bands.
- **Liquid Metal** `liquid-metal`
  A chrome material poured over your SVG or PNG mark or a built-in shape: bands flow, pool along the edges and split slightly into colour at the rims.
- **Caustics Background** `caustics-background`
  A hero on the floor of a pool: caustic light drifts, clicks drop rings that bend it, and the headline casts soft wobbling shadows.
- **Hero Globe** `hero-globe`
  A dotted WebGL2 globe for a marketing hero with pulsing markers, labels that follow them, drag with inertia and arrow keys.
- **Icon Cloud** `icon-cloud`
  Icons on a sphere that turns in 3D and eases the clicked or focused icon to the front; every icon is a real button in one toolbar.
- **Extruded Text** `extruded-text`
  Solid 3D type without WebGL, lit from the pointer, with letters that sink like keycaps.
- **Morphing Text** `morphing-text`
  Words that melt into each other through an SVG threshold filter, cycling a list.
- **Scroll Text Reveal** `scroll-text-reveal`
  A paragraph whose words brighten one after another as it scrolls through the view, with scroll-driven CSS where the browser has it.
- **Reveal Group** `reveal-group`
  Children that fade, slide, scale, blur or zoom in one after another when they scroll into view, once or every time.
- **Stacked Sections** `stacked-sections`
  Sections that pin and stack like cards as you scroll, each earlier one shrinking back a little.
- **Activity Terrain** `activity-terrain`
  A day-by-day activity heatmap that tilts up into a 3D terrain you can turn, with Flat, Terrain and Table views and every day reachable by the arrow keys.
- **Assistant Edge Glow** `assistant-edge-glow`
- **Aura Orb** `aura-orb`

### Changed

- **Site header** `site-header`
  New optional props: a `breakpoint` for the inline nav, counts and badges on drawer entries, and a picture pane width for dropdowns. The drawer no longer hides its own links below the breakpoint.
- **Command menu** `command-menu`
  New optional `actions` (key combinations on the highlighted item, hinted in the footer and announced), `footer` and `initialQuery`.
- **Sidebar** `sidebar`
  The trigger can show a visible word; inside the mobile sheet the collapse toggle is hidden.
- **File tree** `file-tree`
  Each row is the treeitem, so an open folder is named by its own row, not by its children's text.
- **User menu** `user-menu`
  The trigger is named by its visible text.
- **Docs preview** `docs-preview`
  Optional `stage` (show a background behind a sample hero, an illustration beside one, or a hero inside a page), a controlled `tab`, a fixed `viewport` and a per-preview theme; F, R and T shortcuts on the toolbar; Escape leaves full screen even from inside the frame.
- **Docs page header** `docs-page-header`
  Its buttons are 40px tall on touch screens.

### Fixed

- **Docs site**: the menu below 1024px lists every link again; search opens in one tap on phones and ranks titles first; the gallery keeps its filters in the address and shows each item framed at 16:10; group pages, What's new and the introduction show pictures; item pages show the preview first on phones; prose code is highlighted with a Copy button; every page has a Markdown version, and /llms.txt lists them.

## 0.12.0 (2026-12-12) - Desktop chrome, motion tools, surfaces and style presets

16 new items: desktop-style menus, windows and dialogs, a spring and an easing editor, decorative surfaces and backgrounds, and seven style presets for the Theme Customizer. Their ideas come from MIT-licensed design specimens, rewritten from scratch to this kit's tokens, motion and accessibility rules.

### Added

- **Column Browser** `column-browser`
  A hierarchy in side-by-side columns: pick a row and its children open in the next column, so the whole path stays in view. A selected leaf can show a detail column; arrow keys walk down a column and across to the next.
- **Easing Curves** `easing-curves`
  An editor for a cubic-bezier easing: drag or type the handles, start from a CSS keyword or one of the kit's easings, watch a dot ride the curve next to linear, and copy the CSS. EasingCompare replays several curves side by side.
- **Export Dialog** `export-dialog`
  The save step of an export: a file name with its extension, a destination from recent folders or a folder tree, a format with its own options, and Keep both before a file is replaced. Your async export runs inside it with progress, Cancel and a retry after an error.
- **Glass Surface** `glass-surface`
  A frosted, translucent surface for panels and toolbars over a photo or scrolling content, with a theme tint; it turns solid when the reader asks for less transparency.
- **Grain Texture** `grain-texture`
  A fine print grain in your theme's ink, still or flickering like film; the riso variant overprints a few spot-colour shapes slightly out of register.
- **Hand-drawn Sketch** `hand-drawn-sketch`
  Whiteboard drawings that sketch themselves stroke by stroke (an agent flow, a dashboard, a chat with a cited answer), and SketchFrame for a hand-drawn box round any content.
- **Holographic Sheen** `holographic-sheen`
  A foil finish for a pass, a plan card or a badge: bands of your theme colours shift with the pointer under a soft glare. Always on, or on hover and focus only.
- **Isometric Grid** `isometric-grid`
  Isometric graph paper behind your content, with a few outlined blocks that rise in and, if you like, move now and then, keeping clear of your headline.
- **Memphis Pattern** `memphis-pattern`
  Playful geometric confetti (squiggles, zigzags, rings, half discs) in your theme colours that pops in, bobs gently and leaves room for your headline.
- **Menu Bar** `menu-bar`
  Application menus for desktop-style AI apps, following the WAI-ARIA menubar pattern, with shortcuts, checks, radios and submenus.
- **Split Button** `split-button`
  One button for the usual action joined to a chevron with the other ways to do it: Run ▾, Save ▾, Send ▾.
- **Spring Playground** `spring-playground`
  Tune a spring by stiffness, damping and mass, watch it swing next to an ease-out, read its damping ratio, overshoot and settle time, and copy it as a CSS `linear()` easing.
- **Status Item** `status-item`
  A glyph with a state dot and short text at the end of a menu bar, opening a menu or a small panel, for background work such as agents, sync or voice input.
- **Text Clamp** `text-clamp`
  Long text cut to a few lines with Show more only when it really overflows; MiddleTruncate keeps the start and end of a file name or an ID.
- **Window Chrome** `window-chrome`
  A desktop-style window frame for previews and tool panes: window controls, tabs, toolbar and status bar. In a WindowDesk windows drag, resize and come to the front, by pointer or keyboard.
- **Inspector Panel** `inspector-panel`

### Changed

- **Seven style presets** `theme-customizer`
  Frosted Glass, Soft Clay, Swiss Grid, Bauhaus, Art Deco, Terminal and Risograph join the 15 presets, each in light and dark with AA text contrast.
- **Logos and labels read as their visible text** `chat-composer`
  Model and tool logos are drawn as images, so buttons and chips are named by what they show. Same in AI Answer, Trace Waterfall, Context Window, Agent Monitor, Model Picker, Context Treemap and Screen Chat.
- **Numbers present without JavaScript** `number-ticker`
  Number Ticker and Stats Band render their final values in the HTML; a number below the fold rolls up when it comes into view.
- **Invented names in every example**: demo data across the kit uses invented models, tools and companies (Atlas, Nova, Lumen; Forge, Huddle, Pagebook, Ticketry…) instead of real brands. Brand names stay only where they are the feature: sign-in providers, "Open in" targets, card-network detection and the SDKs the adapters work with.
- **Generic tool glyphs**: `toolIcon` draws a brand logo only for the brand's own name; plain words such as "calendar", "drive", "maps" and "browser" get generic calendar, map and web glyphs.
- **Registry on the preview site**: `npx shadcn add https://someuiux.ventrarocket.vn/r/<item>.json` installs items from the preview.

### Fixed

- **Docs pages**: prose pages no longer show their metadata as text, tables render, and the install commands use the real registry address.
- **Gallery**: tiles show a picture of each item and load the live preview only while the pointer rests on them, so the page opens quickly on slow connections.

## 0.11.0 (2026-12-12) - Evals, gateway, billing, account security and media

92 new items and four new categories: Evals & data, Gateway & models and Billing under Blocks, Media under Components. Most are rewrites of MIT, Apache-2.0 and BSD-2-Clause open-source projects (credited in THIRD_PARTY_NOTICES.md); a few are original designs. The only new npm dependencies are TanStack Table and TanStack Virtual, used by the Data Grid alone.

### Added

- **API Keys** `api-keys`
  An API key manager for a developer page: a table of keys with prefix and last four, access, creator, last use and expiry; a create dialog with access per resource and an expiry that shows the secret exactly once; rotate and revoke behind a confirm; and an empty state.
- **ASCII Image** `ascii-image`
  A photo drawn in text characters from the element's own monospace font: denser characters for darker tones, dithered so the tone holds, in the text colour or the photo's own colours. The real image keeps its alt text, and the print develops from the top the first time it is seen.
- **Aurora Text** `aurora-text`
  A headline phrase lit from inside: soft colour fields drift through the letters in different directions and mix, with a soft glow round the letters. Real, selectable text, readable colours in light and dark, one phrase per view.
- **Autocomplete** `autocomplete`
  A text field that suggests as you type. The text is the value and the list only helps: matches in bold, groups, a result limit, inline completion of the rest of the word, and loading, error and empty rows for a remote search.
- **Careers** `careers`
  A careers page. Open roles grouped by team with location, type and salary, filtered by team, location and type (the count is announced; an empty result offers a reset, no roles at all offers an open application). Values, benefits and the hiring steps around it. A job page with the facts, the description in sections and an apply form that validates, sends and confirms.
- **Case Studies** `case-studies`
  Customer stories for a marketing site. An index of cards with the customer, the outcome in one line and a big headline number, filtered by industry; or each story's quote beside its numbers. A story page sets the outcome numbers in a band, then challenge, solution and results with a pull quote, beside a sticky sidebar of facts. Neutral monograms when there is no logo.
- **Chat Indicators** `chat-indicators`
  The small signals of a messaging thread: who is typing, whether your message was sent, delivered or read (with Retry when it failed), a divider at the first unread message, a sticky day pill, and a Jump to latest button with a count.
- **Choice Cards** `choice-cards`
  Options as a grid of cards you pick one or several of: an icon, a title with a badge, supporting text and a price or note, with a radio or check in the corner. Native radios and checkboxes inside, with a most-and-least count for several.
- **Compare Page** `compare-page`
  An "us vs them" page. A feature-by-feature table against one or two alternatives, grouped by area, with your column tinted, a switch to show only the rows that differ, and a short note behind any cell that needs one. Then why teams switch, and how the migration works, step by step, with a call to action.
- **Delete Account** `delete-account`
  Leaving, in one card: what gets deleted and what is kept, anything to settle first, a data export, an optional reason survey, type-your-email to confirm, then a grace period with the date, the days left and Restore. Callbacks only.
- **Description List** `description-list`
  Label and value pairs for record details: beside or above each other, one or two columns, or a compact summary. Copy, row actions, inline edit and empty values marked.
- **Device Login** `device-login`
  Connect a command-line tool or a device with the code it printed: enter the code (or arrive with it in the link), confirm which device asked, from where and when, approve or deny, then a clear return to your terminal.
- **Emoji Picker** `emoji-picker`
  Search about 830 native emoji by name or keyword, jump between categories, pick a skin tone, and keep the ones you use at the top. Arrow keys move through the grid while focus stays in the search box. Inline, or in a popover from any button.
- **Fader** `fader`
  A mixer-style linear control, vertical or horizontal. Press the track to jump there or grab the cap to move it from where it is, hold Shift for fine moves, Escape to give a drag up, double-click to reset. The fill can grow from a centre (balance, a speed around 1×), a scale of marks sits beside the track, an optional meter shows a live level next to it, and the value can be typed.
- **Gateway Illustration** `gateway-illustration`
  A small drawing of an AI gateway for a feature or bento card. One endpoint fans out to providers and each request goes to the next one in turn, or providers sit on a ring and a light runs to the one in use and on to a fallback when a call fails.
- **Halftone Background** `halftone-background`
  A picture printed as a rotated screen of dots, like a newspaper photo: a lit sphere, or any image of yours. A loupe under the pointer prints finer, and the print sweeps in the first time it comes into view.
- **Image Cropper** `image-cropper`
  A photo crop where the frame stays still and the image moves under it: drag to pan, pinch, wheel or slide to zoom, straighten by a few degrees, turn by quarters and flip. The image always fills the frame, whatever the angle, and the crop exports at source resolution through the same transform the preview draws.
- **Invite Members** `invite-members`
  Invite people to a workspace on its own, as a card or a dialog: type or paste any number of addresses (a whole list from a mail client works), give each one its own role, share an invite link with its expiry, copy and reset, and resend or revoke pending invites. Callbacks only.
- **Key Value** `key-value`
  Rows of keys and values for environment variables, request headers or metadata. Add and remove from the keyboard, paste a .env block to fill many rows, flag duplicates and your own checks, mask secrets, and switch to editing it all as text.
- **Knob** `knob`
  A rotary control for one parameter: turn it around its centre or drag up and down, hold Shift for fine moves, use the wheel or the keys, and double-click to reset. The arc can grow from a centre (pan, pitch), the scale can be logarithmic (frequency), marks can carry labels, and the value can be typed. Compact where a row of sliders would not fit: voice settings, an equalizer, generation parameters.
- **Legal Page** `legal-page`
  The layout a privacy policy or terms share. The title, when it last changed, the version and a link to earlier versions, an optional plain-language overview, then each numbered section with an "In short" box above the legal text. A sticky table of contents marks the section in view: a sidebar on wide screens, a bar that scrolls sideways on a phone.
- **Lightbox** `lightbox`
  One image at a time over the page, with the rest of the set a key away: arrows, swipe, thumbnails, click to zoom and drag to pan, a caption and download. Built on the native dialog element, so focus stays inside, Escape closes it and focus goes back to the thumbnail that opened it. A thumbnail grid that opens it is included.
- **Message Scroller** `message-scroller`
  The scroll plumbing of a chat: it follows the newest message while it streams, lets go the moment the reader scrolls up, places a new question at the top with room for its answer, keeps the reader's place when older history loads above, and offers jump buttons.
- **Notification Preferences** `notification-preferences`
  Events by channel (in-app, email, push, webhook) in collapsible groups with a box per group and channel, saved as you click. Channels that aren't ready set up in place: push asks for permission, a webhook takes a URL and sends a test. Pause everything for an hour, until morning or a week.
- **OAuth Consent** `oauth-consent`
  The Authorize-app screen OAuth and MCP clients send people to: the app and the account side by side, what it asks for in plain words with risky scopes marked, where the answer goes, Deny and Allow. Plus a Connected apps list to revoke access.
- **Overflow List** `overflow-list`
  Avatars, badges or chips that fit the room they have: it shows what fits in one or more lines and folds the rest into a +N button that opens the full list.
- **Passkeys** `passkeys`
  The passkeys on an account: add one (name it, then follow the device prompt), see where each lives with when it was added and last used, rename it in place and remove it with a warning before the last way in goes. Empty, loading and unsupported-browser states. Callbacks only.
- **Phone Input** `phone-input`
  A phone number with its country: a searchable list with flags and calling codes, formatting per country as you type, and a pasted +44… number that picks its own country. The value is E.164.
- **Reaction Bar** `reaction-bar`
  Emoji reactions under a chat message: chips with counts that you toggle, who reacted on hover or focus, a quick row of six reactions, and the full emoji picker behind More. Your reaction pops in; one toolbar for the keyboard.
- **Relative Time** `relative-time`
  A timestamp that reads "3 min ago" and keeps itself current, with a card on hover or focus that gives the exact time in your zone and any others you list.
- **Reply Preview** `reply-preview`
  Threaded replies in a chat: the strip above the composer that says who you are replying to, the quote inside the sent reply that jumps back to the original, and a highlight for the message it lands on. Escape or ✕ cancels.
- **Reset Password** `reset-password`
  The page an emailed reset link opens: it checks the link, shows whose password is changing, takes the new one with a strength meter and a confirm field, offers to sign out every other device, and counts down to sign in. Expired, already-used and broken links each get their own screen with a way to ask for a new one.
- **Responsive Dialog** `responsive-dialog`
  One dialog that is a centred modal on wide screens and a bottom drawer you pull down to dismiss on phones. Switching keeps the content and what was typed.
- **Scroller** `scroller`
  A scroll area whose edges fade out where there is more to see: vertical, horizontal or both, with optional arrow buttons that page on click and glide while held.
- **SDK Quickstart** `sdk-quickstart`
  The developer section of a landing page. Three numbered steps: install with a package-manager switch, a short snippet in language tabs, and Run it, which prints the sample output line by line. Beside it, a card that hands the whole setup to a coding agent as a prompt to copy. Built from Code Block, Tabs and Open in AI.
- **Security Checkpoint** `security-checkpoint`
  A guard card for a security or guardrails feature. Lanes of traffic stream in from the left: allowed requests pass behind the card and carry on, blocked ones stop at its edge on a marked dot.
- **Selection Toolbar** `selection-toolbar`
  Select text and a toolbar floats above it with actions for that text: ask AI, explain, shorten, quote, copy. Mouse, touch and keyboard selections all open it.
- **Sessions & Devices** `sessions-devices`
  Where an account is signed in: device kind, browser and system, place and last activity, this device marked and new sign-ins flagged; rows open for details, sign out one session or all others.
- **Speed Dial** `speed-dial`
  A floating action button that fans out a few related actions: up, down, left or right, with labels beside them or as tooltips.
- **Time Picker** `time-picker`
  A time of day in segments you type or step with the arrow keys, with a popover of scrolling columns. 12 or 24-hour clock, minute steps, earliest and latest times, Now and Clear.
- **Topo Background** `topo-background`
  A living contour map behind your content. Seeded terrain drifts slowly, every fifth line is heavier with its elevation printed on it, and the labels keep clear of your copy. Move the pointer to raise a hill; click to send a ripple.
- **Trust Section** `trust-section`
  Security and compliance proof. On the homepage: the standards you meet as neutral text chips (never certification marks) beside a card of what you do about it, or one centred strip of chips. On a trust page: each standard with its status, controls grouped by area in tabs, where data lives, the subprocessors you use and a form to request the audit report.
- **Two-Factor Setup** `two-factor-setup`
  Turn on an authenticator app: scan a QR code or type the key, check a code, save backup codes (copy or download) and confirm, then later make new codes or turn it off behind a current code.
- **Upload Queue** `upload-queue`
  A tray of uploads that sends files a few at a time through your own upload function: overall progress and time left in the header, a row per file with its own progress, cancel and retry, and a button that folds it down to the header so people can keep working while files go up.
- **Video Player** `video-player`
  A native video element with controls of its own: play, a scrubber that shows what has buffered, time, volume, captions, speed, picture-in-picture and full screen. Every control is a real button or range input, and the usual shortcuts work while focus is inside the player.
- **Waitlist** `waitlist`
  A pre-launch waitlist. Before joining: the pitch, the launch date with the days to go, an email field and how many people are already in line. After: your place in line with a progress bar, and a referral link to copy that moves you up for every friend who joins. A card for inside a page, or the whole pre-launch hero.
- **Annotation Queue** `annotation-queue`
- **Automations** `automations`
- **Cancel Flow** `cancel-flow`
- **Chat Projects** `chat-projects`
- **Checkout** `checkout`
- **Checkpoint History** `checkpoint-history`
- **Command Fold** `command-fold`
- **Confusion Matrix** `confusion-matrix`
- **Connection State** `connection-state`
- **Credits Wallet** `credits-wallet`
- **Dataset Manager** `dataset-manager`
- **DTMF Keypad** `dtmf-keypad`
- **Elicitation Form** `elicitation-form`
- **Experiment Compare** `experiment-compare`
- **Fine-tune Job** `fine-tune-job`
- **Flame Graph** `flame-graph`
- **Flow Graph** `flow-graph`
- **Funnel Chart** `funnel-chart`
- **Latency CDF** `latency-cdf`
- **LLM Alerts** `llm-alerts`
- **MCP Add Server** `mcp-add-server`
- **Model Leaderboard** `model-leaderboard`
- **Model Pricing Table** `model-pricing-table`
- **Model Router** `model-router`
- **Prompt Registry** `prompt-registry`
- **Provider Keys** `provider-keys`
- **Pull Request Bar** `pull-request-bar`
- **Queue Monitor** `queue-monitor`
- **Quota Banner** `quota-banner`
- **Radar Chart** `radar-chart`
- **Rate Limit Rules** `rate-limit-rules`
- **Reviewable Diff** `reviewable-diff`
- **Run Stopped** `run-stopped`
- **Sankey Chart** `sankey-chart`
- **Share Chat** `share-chat`
- **Skills Library** `skills-library`
- **Spend Limits** `spend-limits`
- **Subagent List** `subagent-list`
- **Todo List** `todo-list`
- **Upgrade Gate** `upgrade-gate`
- **UX Verification** `ux-verification`
- **Voice Session** `voice-session`
- **Voice Visualizer** `voice-visualizer`
- **Waterfall Chart** `waterfall-chart`
- **Web Search Progress** `web-search-progress`
- **Data Grid** `data-grid`

### Changed
- **Inline Diff**: each change's header stays in view on long lines, so Accept and Reject are always reachable.

## 0.10.0 (2026-12-04) - Chat states, answer cards, voice, coding agents and admin templates

108 new items rewritten from MIT and Apache-2.0 open-source kits (credited in THIRD_PARTY_NOTICES.md) to this kit's tokens, motion and accessibility rules, with no new npm dependencies.

### Added

- **Access Denied** `access-denied`
  The two "you can't see this" pages. 401: you're not signed in, so sign in and come right back. 403: who is signed in, a switch-account action, and a request-access flow with a role and a note that ends in a pending state you can withdraw. Same frame as Error Pages.
- **Action Bar** `action-bar`
  A floating bar for bulk actions on a selection: the count, a clear button, actions in a toolbar, and Undo after an action that can be undone.
- **Auth Split** `auth-split`
  A sign-in or sign-up screen split in two: the Auth card on one half, a photo, a customer quote or both on the other. Full page or a single card, panel on either side; below the split the panel steps aside and the form stays.
- **Border Trail** `border-trail`
  A short trail of light that runs round an element's border at a steady speed while work is in progress: a prompt box while an answer streams, a card while it syncs. It turns the corners with the border, fades in and out with `active`, pauses offscreen, and becomes a still tinted ring with reduced motion.
- **Color Picker** `color-picker`
  Pick a colour on a saturation and brightness area with hue and opacity sliders, HEX, RGB or HSL fields, swatches and the eyedropper.
- **Compare Slider** `compare-slider`
  Two layers in one frame with a divider between them. Drag the divider, or focus its knob and use the arrow keys, to show more of one side. Horizontal or vertical, with a label on each side.
- **Confetti** `confetti`
  A burst of confetti for a moment worth marking: a finished setup, a first deploy, a goal reached. Burst over the whole page from any point or element, keep it inside a card, or use the button that bursts from itself. A small canvas engine with no dependencies, skipped entirely with reduced motion.
- **Editable** `editable`
  Text that turns into a field in place: click, Enter or F2 to edit, Enter to save, Escape to restore.
- **File Tree** `file-tree`
  Files and folders as a tree you can drive from the keyboard: arrows, Home and End, type a name to jump to it, * to open every sibling folder. Git status letters, one selected file, and Enter or a double-click to open it.
- **Forgot Password** `forgot-password`
  The password reset flow in one card: ask for the email, say a link is on its way without revealing whether the account exists, then choose a new password with a strength meter and a confirm field. Resend and rate-limit countdowns, an expired-link state, callbacks only.
- **Gauge** `gauge`
  One value in a range, drawn as a ring, a three-quarter arc or a semicircle with the value in the middle. Thresholds set the colour and a status word together, so the zone never rests on colour alone.
- **Glow Effect** `glow-effect`
  A soft, blurred glow of colour behind a button or a card that rotates, pulses, breathes or flows, always or only on hover and focus. It keeps the element's outline and bleeds past its edges by the blur. Transform and opacity only, pauses offscreen, still with reduced motion.
- **Highlighter** `highlighter`
  A hand-drawn mark on a phrase in your copy: marker highlight, underline, box, circle, strike-through, cross-out or brackets, drawn in SVG as it scrolls into view.
- **How It Works** `how-it-works`
  The three or four steps from sign-up to value, for a marketing page. Numbered steps joined by a line, side by side and as a timeline on phones; or a step list beside a picture of the active step, which can advance on its own with a progress bar and a pause button.
- **Integrations Section** `integrations-section`
  What your product connects to, for a marketing page. Cards with a mark, name, category and a line of text, filtered by category chips; or a ring of connectors around your mark, with a soft pulse along each spoke and the pointed-at connector named below. Neutral monograms when there is no logo.
- **Keyboard Shortcuts** `keyboard-shortcuts`
  A shortcuts sheet you open with ? that lists grouped shortcuts with a filter, and a hook for single keys, ⌘/Ctrl combos and G-then-key chords. Keys show as ⌘ on a Mac and Ctrl elsewhere, a waiting chord shows a hint, and nothing fires while you type in a field.
- **LED Matrix** `led-matrix`
  A dot-matrix display on a crisp canvas: a still pattern, a frame animation, text that scrolls through, or a level meter. Lit cells come on at once and fade like phosphor, with a soft glow. It ships a 5 × 7 font, a loader, pulse, wave and snake, and holds still offscreen, in a hidden tab and under reduced motion.
- **Light Rays** `light-rays`
  Soft beams of light fanning down from the top of a hero, each fading in and swaying on its own slow cycle.
- **Link Preview** `link-preview`
  A link shown as a card: the page's picture, its site, title and a line of description, opening in a new tab. A compact row for lists of sources, a skeleton in the final shape while the details load, and the site's initial where there is no icon. Unsafe links render as plain text.
- **Magic Card** `magic-card`
  A card whose border lights up under your pointer, with a soft light behind its content. The light follows with a light ease, fades in on hover and out on leave, and keyboard focus inside the card lights the focused control. Transform and opacity only; off on touch, still with reduced motion.
- **Magnetic** `magnetic`
  Wrap a button, an icon or a link and it leans toward your pointer as it comes near, more the closer it gets, then springs back when the pointer moves away. Only an inner layer moves, so the layout and the place you aim at stay put. Off on touch, while offscreen and with reduced motion.
- **Markdown Stream** `markdown-stream`
  Renders the markdown a model writes while it streams in: headings, emphasis, inline and fenced code, nested and task lists, quotes, tables and safe links. No dependency, no raw HTML, and nothing jumps while tokens arrive.
- **Mask Input** `mask-input`
  A field that formats as you type: phone, date, time, card number, expiry, postal code, MAC address, currency or your own pattern.
- **Masonry** `masonry`
  Cards of different heights in balanced columns. Each card goes to the shortest column, so the columns end close together, while the cards stay in the DOM in the order you pass them, so Tab and screen readers follow that order.
- **Mention Input** `mention-input`
  A text area that suggests people, channels or anything else after @ or #, inserts the pick, tints mentions and removes each one whole.
- **Meteors** `meteors`
  Thin meteors streaking across a hero at one angle, each at its own pace, already mid-shower on the first frame.
- **Morphing Dialog** `morphing-dialog`
  A card that grows into a dialog and shrinks back into its place. The card's frame, image, title and subtitle travel to their spots in the dialog, so it reads as one object opening up. A native modal dialog: focus moves in and is trapped, Escape and a click outside close it, the page behind is inert and focus returns to the card.
- **Number Field** `number-field`
  Type a number or step it with buttons and keys. Min, max and step, press-and-hold repeat, and locale formatting for currency, units and percent, parsed back the same way.
- **Progressive Blur** `progressive-blur`
  A blur that grows toward one edge of a scroll area, an image or a panel, so content fades out under a header, a caption or the end of a list instead of being cut off. Stacked blur layers ramp up without visible steps, with an optional tint into the surface colour. No motion.
- **QR Code** `qr-code`
  Turns a link or any text into a QR code drawn as one crisp SVG path. Pick the error-correction level and quiet zone, add a monogram or icon in the centre, and let people copy the value or save the code as PNG or SVG. It stays dark on light in both themes, so phones can always read it.
- **Rating** `rating`
  A row of stars to score something, in whole or half steps, with a hover preview and a read-only display that fills any fraction.
- **Ripple** `ripple`
  Concentric rings breathing out from the centre, to point at a logo, an avatar or a waiting state.
- **Scroll Progress** `scroll-progress`
  A thin bar that fills as you scroll the page or a scroll area, for reading progress on articles, docs and long forms. It can sit at the top or bottom, show a faint track, ease with a short spring and report progress so you can show a percentage. Nothing runs while the page is still.
- **Scroll Spy** `scroll-spy`
  A table of contents that follows the reader. The link of the section in view is marked as you scroll a container or the page, a click scrolls its section in under the sticky header, and the end of the scroll always lights the last item. Vertical beside the content or horizontal as a bar of tabs.
- **Signature Pad** `signature-pad`
  Sign with a mouse, pen or finger in smooth strokes that thin with speed and follow pen pressure. Undo, redo and clear, a Type tab for keyboard users, and export to PNG or SVG.
- **Split-Flap Text** `split-flap-text`
  Departure-board lettering: every tile flips through its drum to the next letter on a real hinge, a beat after its neighbour. Shows a status or cycles words.
- **Spotlight** `spotlight`
  A soft light that follows your pointer inside any element: a hero, a card, a stat tile. Drop it inside and it sits behind the content and above the background, fades in on hover and out on leave, and lights the focused control for keyboard users. Exports usePointerLight to drive lights of your own.
- **Tags Input** `tags-input`
  Type a word and press Enter or a comma to make it a tag; paste a list, walk the tags with the arrow keys, remove with Backspace.
- **Text Animate** `text-animate`
  Text that enters word by word, letter by letter or line by line, with a fade, blur, slide or scale, on mount or when it scrolls into view.
- **Text Morph** `text-morph`
  A label that morphs into its next value: shared letters glide to their new place, the rest fade, and the label can keep its widest width so nothing around it moves.
- **Theme Customizer** `theme-customizer`
  Pick a theme preset, light or dark, a corner radius and a font scale, and see it live in a scoped preview without recolouring the rest of the page. Copy the result as shadcn CSS variables for globals.css. 15 presets: the kit's Neutral and 14 adapted from open-source themes (see THIRD_PARTY_NOTICES.md).
- **Tour** `tour`
  A product tour: the page dims around one element at a time while a card beside it explains it, with Back, Next and a step count.
- **Tree View** `tree-view`
  Any nested data as a tree you drive with the keyboard: one or many selected rows, tri-state checkboxes, disabled nodes, and children that load the first time a branch opens.
- **Verify Email** `verify-email`
  Confirm an address after sign-up, by a one-time code or by a link. The code is checked as soon as the last digit is in; wrong, expired and locked codes each say what to do next. Resend countdown, change email, and a verified state with a Continue action.
- **Waveform** `waveform`
  Audio as bars on a crisp canvas. A static waveform from peaks you pass (or decode from a file with one helper), a scrolling one for a recording in progress, and a scrubber you drag or move with the keyboard, with the played part in the accent colour. Bars snap to device pixels, follow the theme and repaint only when something changes.
- **Agent Card** `agent-card`
- **Agent Event Log** `agent-event-log`
- **Agent Shopping Panel** `agent-shopping-panel`
- **Assistant Launcher** `assistant-launcher`
- **Audit Log** `audit-log`
- **Bar List** `bar-list`
- **Bar Visualizer** `bar-visualizer`
- **Billing** `template-billing`
- **Category Bar** `category-bar`
- **Chat Thread** `chat-thread`
- **Code Runner** `code-runner`
- **Cohort Retention** `cohort-retention`
- **Commit Card** `commit-card`
- **Comparison Card** `comparison-card`
- **Confidence Marker** `confidence-marker`
- **Conversation Map** `conversation-map`
- **Dumbbell Chart** `dumbbell-chart`
- **E-commerce Admin** `template-ecommerce-admin`
- **Environment Variables** `environment-variables`
- **File Manager** `template-file-manager`
- **Guardrail Notice** `guardrail-notice`
- **Image Generation** `image-generation`
- **Integrations Directory** `integrations-directory`
- **Item Carousel** `item-carousel`
- **Live Waveform** `live-waveform`
- **LLM Playground** `template-llm-playground`
- **Mail** `template-mail`
- **Memory Chips** `memory-chips`
- **Message Branches** `message-branches`
- **Message Edit** `message-edit`
- **Message Queue** `message-queue`
- **Message Timing** `message-timing`
- **Mic Selector** `mic-selector`
- **Option List** `option-list`
- **Order Summary** `order-summary`
- **Package Info** `package-info`
- **Parameter Slider** `parameter-slider`
- **Permission Grant** `permission-grant`
- **PII Redaction** `pii-redaction`
- **Preferences Panel** `preferences-panel`
- **Punch Card** `punch-card`
- **Question Flow** `question-flow`
- **Quote Reply** `quote-reply`
- **Reasoning Effort** `reasoning-effort`
- **Recommendation Card** `recommendation-card`
- **Regenerate Menu** `regenerate-menu`
- **Research Report** `research-report`
- **Retrieval Chunks** `retrieval-chunks`
- **Roles & Permissions** `roles-permissions`
- **Schedule Card** `schedule-card`
- **Schema Display** `schema-display`
- **Spark Chart** `spark-chart`
- **Stack Trace** `stack-trace`
- **Storefront** `template-storefront`
- **Stream Status** `stream-status`
- **Support Ops** `template-support-ops`
- **Test Results** `test-results`
- **Token Alternatives** `token-alternatives`
- **Transcript Viewer** `transcript-viewer`
- **Users Admin** `template-users-admin`
- **Voice Button** `voice-button`
- **Voice Form** `voice-form`
- **Web Preview** `web-preview`

### Changed

- **Data table row names and counts** `data-table`
  Row checkboxes are named after the row ("Select Mara Lindqvist") and the count uses a noun ("3 of 24 members"). New optional props `noun` and `getRowLabel`.
- **Invalid field with focus** `input`
  A focused invalid field shows a stronger red ring, so it stands apart from the other invalid fields. Same in combobox, date pickers, number field, tags input and signature pad.
- **Toasts above dialogs** `toast`
  While a modal dialog or sheet is open, toasts move into it and stay clickable and reachable by Tab; toasts already showing do not replay their entrance.
- **Spend Overview fill height and neutral demo company** `template-spend-overview`
- **Agent board cards**: the title is the card's button, Approve and Deny are no longer nested in it.
- **Accessibility and hydration pass over the templates, runs and traces, agents and ops pages**

### Fixed

- **Carousel list markup** `carousel`: the track no longer puts `role="group"` slides in a `<ul>` (axe "list" violation).
- **Floating panels could loop** `popover`: the shared placement hook no longer sets state when nothing moved, which could end in "Maximum update depth exceeded".
- **Hydration mismatches**: the context-menu anchor, combobox `presentation="auto"`, and the date labels and today mark in the calendar and date range picker now render the same on the server and in the browser.
- **Menu reopened quickly** `menu`: reopening during the exit fade puts focus in the new panel and Escape closes it.
- **Calendar contrast** `calendar`: selectable days from the next or previous month meet AA contrast.
- **Invisible focus rings**: agent board cards, MCP servers, workflow builder, uptime bar, screen chat, event calendar and the bento demo set `outline-none` with a width but no style, so the ring never showed.
- **App Dashboard fill height** `template-app-dashboard`: in `fill` layout the main column scrolls inside the frame.
- **Accessibility pass over 80 existing pages**: every page now passes the kit's UI/UX gate (axe AA in light and dark, a visible focus ring on every Tab stop, no 390px overflow, no console or hydration errors). Muted and accent text that fell under 4.5:1 is one step darker; small targets are at least 24px; focus rings clipped by their frame are drawn inside it.
- **Hydration under reduced motion and on other machines**: avatar, sortable, emoji-lens, ai-answer, screen-chat, kanban-board and others read reduced motion through `useReducedMotion()` instead of during render; float maths written into styles is rounded so the server and the browser agree.
- **Time slots Confirm** `time-slots`: Confirm sits under the list instead of inside the listbox (a listbox may only hold options), labelled with the chosen time and the next Tab stop.
- **Chat composer without a frame** `chat-composer`: `frame={false}` shows a focus ring.
- **Structure**: the comment "new" divider, the sortable whole-row handle, the webhooks delivery list, the event calendar grid, the dither heatmap header and the page header menu now use valid list, grid and ARIA markup; nested controls in workflow builder and day agenda are untangled.
- **Avatar fallback demo** `avatar`: the broken-photo example no longer requests a missing file.
- **Comment times and hydration** `comment`: the "5m" label is written once the page is live and then follows the clock each minute, so a page rendered earlier on the server (or at build time) no longer hydrates with different text.

## 0.9.4 (2026-11-20) - AI whiteboard and an AI CMS

A whiteboard a person and an AI build together, with questions asked on the board, an AI CMS template and blocks, a JSON inspector, chart morphs and new marketing pieces.

### Added

- **Announcement Pill** `announcement-pill`
  A New pill for above a hero headline that grows in place into a small changelog card: a date, a title, two lines, an image or up to three points, and a link. Hover or keyboard focus previews it, click or Enter keeps it open with a close button, and Esc or a click outside closes it and returns focus to the pill. The card overlays the page, so the hero never moves. `fromChangelogEntry` turns a changelog-feed entry into the card.
- **Badge overlay variant** `badge`
  `variant="overlay"` is a badge for sitting on a photo or thumbnail: an opaque surface, the tone's ink and a hairline ring, with no shadow. It works in all six tones.
- **Context Memory** `context-memory`
  A long conversation folds into a few memory notes and the next run recalls the right one. The lines fly into the shelf as the counter ticks down, and a line is drawn from the recalled note to the new run. It is a 4:3 card for bento grids, a wide three-part scene from 560px, and a compact single-card dashboard mode (`quiet`). It takes `notes`, `thread`, `recall`, `prompt`, `answer`, `mode` (loop or once) and `quiet`, pauses offscreen and in hidden tabs, and shows the finished frame under reduced motion.
- **JSON Inspector** `json-inspector`
  Read a JSON payload as a tree: fold any level, search keys and values across the whole document with a match count and next and previous, and copy the focused node's path (`data.items[0].id`) or its value. Arrow keys, Home and End move the focus, `c` and `p` copy, `/` jumps to search. Only the rows in view are rendered, so thousands of lines stay fast. Raw text that does not parse shows the message, the line and column, and the lines around it with a mark.
- **AI collaborator on the board** `ai-collaborator`
- **AI whiteboard** `ai-whiteboard`
- **Media library** `media-library`
- **Revision history** `revision-history`

### Changed

- **Data table footer on narrow tables** `data-table`
  Under 28rem the paging footer is one line: the range ("1–8 of 8") and two icon buttons. The Rows select and "Page 1 of 1" show from 28rem. It follows the table's own width, not the window's.
- **Demos fill the window in full screen** `docs-preview`
  In full screen the preview now sets `--su-demo-h`, the window height left after the toolbar, the padding, the demo controls row and the zoom. A canvas-like demo can size to it with `h-[var(--su-demo-h,560px)]` and keeps its own height everywhere else.
- **Hero eyebrow takes an element** `hero`
  The `eyebrow` of every hero layout also takes your own element, such as an Announcement Pill, in place of the built-in line.
- **A co-writer writing live**
- **A Hand tool to pan the whiteboard**
- **AI CMS template**
- **AI in the post editor**
- **Ask on the board**: question actions that build linked guide panels.
- **Board context and math objects**
- **Chart Morph**
- **Content table**
- **Editorial desk block**
- **JSON Inspector diff and schema hints**
- **Post editor**
- **SEO panel**
- **Testimonials Faces**
- **Underline stretches of text**
- **Canvases refit when their box changes height**
- **Cover thumbnail and SEO ring in the content table**
- **Media library search by description, AI tags and focal point**
- **Prompt editor handle**

### Fixed

- **Docs preview fills the window in full screen** `docs-preview`
  In full screen the framed preview now fills the window under the toolbar, at every width and zoom, instead of keeping its inline height. A preview that is itself an iframe can use the new `--su-full-h` variable (`h-[var(--su-full-h,720px)]`).
- **Phone width restored on load** `docs-preview`, `app-shell`
  A preview that opens in a width remembered from the last visit starts at a full height instead of 240px, then follows its page. An App Shell with `layout="fill"` now contains its absolutely placed children, so hidden live-region text no longer adds a second scrollbar to a framed page.

## 0.9.3 (2026-11-19) - Agent inbox and live app screens

A human-in-the-loop inbox, activity capsules, media and call surfaces, three new templates and a quiz set, plus strict index fixes across the kit.

### Added

- **Agent Graph tintAgents** `agent-graph`
  The new `tintAgents` prop colour-codes every agent node: its border and surface take the agent's colour, the same one the links, streaks and Approval Prompt use, so a team whose agents share one provider logo can still be told apart at a glance. Off by default.
- **Animated Number** `animated-number`
  A number whose changed digits roll up or down to the new value, for live metrics such as runs, spend or a rate. Format it with Intl options (currency, percent, decimals, signDisplay) or a function. Only the digits that change move, upward when the value rose and downward when it fell; nothing plays on first render, on an identical value or with reduced motion, and screen readers get the final text.
- **Answer Pad** `answer-pad`
  The student's phone view of a live quiz question: big tap targets for the choices, locked after one answer, with waiting, right and wrong states. The answer shows at once and is sent in the background; if sending fails it stays saved and goes again when the phone is back online.
- **Approval prompt Edit button** `approval-prompt`
  `ApprovalPrompt` takes `onEdit`, which adds an Edit button between Deny and Approve for changing the proposal before deciding. Without it the prompt is unchanged.
- **Approval prompt renderDetail** `approval-prompt`
  The new `renderDetail` prop replaces the code block under the request title with your own node, such as a small diff of the change, a cost line and a risk badge, so the person sees exactly what they are approving.
- **Area Trend Card** `area-trend-card`
  A card for a total made of parts over time: a headline total with its change, a period dropdown, a soft-gradient area chart (stacked, overlaid or 100% share) and a legend with each part's total. Pointing at a band, a line or a legend entry swaps the headline to that part's total, with the digits rolling. Nothing plays on first render or with reduced motion.
- **Calendar, the month grid on its own** `calendar`, `date-picker`, `date-range-picker`
  New `calendar` item: a month grid with single, range and multiple selection, one or two months, controlled or default month, a `renderDay` slot for dots and badges, outside days and fixed or flexible week rows. Date Picker and Date Range Picker are now built on it with no change in behaviour, and Date Range Picker still exports `Calendar` and its date helpers from the old path. Paging a month fades the grid in for 120ms.
- **Call overlay, a call and recording pill** `call-overlay`
  New item `call-overlay`, built on `live-activity`: `CallOverlay` shows connecting, live, on hold, muted, recording and ended as a pill with the clock, mute and end, opening into a card with who is speaking, hold, record and an inline "End this call?" step. `RecordingOverlay` has a red dot, pause or resume, stop and a Discard that asks first. It is controlled and never opens a microphone, and it speaks to a screen reader once per change of state, not on every tick.
- **Carousel on native scroll-snap** `carousel`
  New `carousel` item: slides that snap into place with native scroll, one to four per view, with arrow buttons, the arrow keys, Home and End and dots that all move the same scroll position. Screen readers get a carousel with n of N slides; reduced motion jumps instead of gliding.
- **Catalog grid: tier pills, search, sections and hover previews** `catalog-grid`
  Catalog Grid can show All, New, Free and Pro pills with counts and a search box over the titles, group a long catalogue into titled sections, and mount live previews only while a card is hovered or focused (liveOn="hover"), so nothing runs at load. A live preview now waits until it has content before it covers the poster.
- **Chart annotations can show their label** `chart`
  A chart annotation takes `showLabel` to write its label in small mono type beside the marker, on the side with more room, instead of only in the hover tooltip.
- **Chart draws donuts and pies** `chart`
  `Chart` takes `type="donut"` and `type="pie"`, in plain SVG with no dependency. One slice per row of `data`, sized by the first series, with a small gap between slices. A donut takes `thickness` and a `center` slot, `"total"` for the rolling sum of the visible slices or any node. The legend toggles slices and the rest reflow, arrow keys read each slice with its share, `onSelect` and `selected` work as for bars, and a screen-reader table lists every slice. A value change tweens the angles over 280ms; the first render and reduced motion play nothing.
- **Chart draws progress rings** `chart`
  `Chart` takes `type="rings"`: concentric progress rings, one per row, the first outermost. Each row carries a value and a goal (`goalKey`), and the arc runs clockwise from 12 o'clock over a faint track of the same hue. Past the goal the arc laps the start, up to three laps, with a soft shadow on its end so the overlap reads. The legend shows value, goal and percent and toggles rings, arrow keys read a ring, `center="total"` writes the overall progress, and a value change sweeps the arc over 280ms. The first render and reduced motion play nothing.
- **Chart end dot, fixed slots, a faded area and dashboard props** `chart`
  Lines and areas take `endDot`, a dot on the last point of each line that glides with the line when the data changes. `slots` fixes the number of x slots, so a new point extends the line to the right while the old points stay put (a shorter list cross-fades). `fadeArea` fills an area with a gradient from about 14% of the line colour to nothing. For dashboards: a series can sit on a second, right-hand axis (`axis: "right"`, with `formatRight` and `domainRight`), be drawn dashed, and carry an `icon`; `annotations` mark an x position with a dashed line and a tooltip (a deploy, an incident); `endLabels` write each series' latest value, rolling, at its line end; `focusSeries` dims the other series while an end label or legend entry is hovered. All are off by default.
- **Chart points can be selected** `chart`
  Chart takes `onSelect`, `selected` and `defaultSelected`. A click, or Enter or Space on the point the arrow keys are on, calls `onSelect(index, datum)`. The selected point stays lit (bars) or ringed (lines and areas), and the chart's label and live region name it for screen readers. Works with `valueLabels` and `barColors`.
- **Chart, percent areas and gradient fills** `chart`
  `stacked="percent"` stacks each category's share of its total: the axis runs 0 to 100% and the tooltip shows the share and the value (bars too). `fadeArea` now also fills stacked and overlaid areas with a gradient (a number sets the top opacity) and draws their lines at 1.5px. `curve="smooth" | "linear"` joins `smooth`, and stacked bands now follow the same curve on both edges so they meet without gaps. `cursorLine` picks a dashed or solid hover line. `hoverSeries`, `focusedSeries` and `onFocusSeries` let the plot pick the series under the pointer, band or nearest line, to dim the rest or drive a headline. `stacked={true}` works as before.
- **Chat composer agent header, agent picker, effort and skill chips** `chat-composer`
  `ChatComposer` can now show who you are talking to: `agents` adds an "Agent: Name" menu to the toolbar and `header` adds the avatar with "Name: role" above the text (the current agent, or an identity of its own). `effort` shows a muted "(High)" beside the model. `skills` adds "Run a skill or ask anything" with `/command` chips that put the command in the text, and `ComposerSkills` places that row anywhere, for example under the card, wrapping the chips in even rows. `header` can take an `avatarNode` of your own. Without these props the composer looks and works as before.
- **Class Roster** `class-roster`
  A teacher's class list with search, today's attendance as a chip that cycles Present, Late, Absent and Excused, the average so far and when each student was last active.
- **Composer working glow, thinking marks, landing attachments** `chat-composer`, `thinking-indicator`, `thinking-state`
  Chat Composer lights up while the agent runs: a band of --su-accent travels around the card border and fades in and out with the state. Attachments land one by one, show upload progress and collapse smoothly on remove. The new Thinking Indicator adds one-line indicator with four small glyphs (dot grid wave, node chain pulse, filling ring, breathing bars), a shimmering status label and a live timer, and Thinking State can use one in its header.
- **Context menu, right-click and long press** `context-menu`
  New `context-menu` item: the menu under the pointer. Right-click opens it at the pointer, Shift+F10 or the menu key at the region, and a long press (500ms, 8px of drift allowed) on touch and pen. It is Menu with `openOn="contextmenu"`, so sections, checked rows, submenus and typeahead all work.
- **Data table filter chips and bulk action bar** `data-table`
  Columns can declare a filter `variant` (text, select, range, date) and `filterBar` shows one chip per column: a select lists its values with live counts, a range is a slider with two number fields, a date is a calendar range. The state is one plain object you can control, and `rowFilter` lets your own filter UI add a rule. `bulkActions` adds a bar for the selected rows (count, your buttons, clear, Esc) that rises in over 180ms and leaves in 120ms.
- **Data Table rowClassName** `data-table`
  `rowClassName` adds classes to a single row, for example a fade-in on a row that just arrived.
- **Dither Field can dither a picture** `dither-field`, `backgrounds-core`
  Pass `src` and Dither Field redraws that image as chunky ordered-dither cells: the picture is drawn small, each RGB channel is thresholded against the Bayer matrix so the colour is kept, and it is scaled back up with smoothing off. `cell` sets the cell size (3 px by default), `levels` the colour levels per channel (6 by default; 4 or fewer shows hue speckle on photos), `blur` softens busy photos first, and `fit` and `position` place the image. It draws once and again only on resize or when the source changes.

  `tone` picks how it is thresholded: "luma" (default) patterns only the lightness and keeps each cell's hue, so bright areas show no pink or green speckle; "channel" quantises R, G and B separately for a palette look.
- **Donut rounded ends and partial slices** `chart`
  The Chart donut takes `rounded`, which gives every slice round ends while keeping the gap between slices, and `maxKey`, which makes each slice's arc follow its max and fills the value's share of it over a faint track in the same colour. Without them the donut and pie are unchanged.
- **Drawer, a bottom sheet with a trigger** `drawer`
  New `drawer` item: Sheet from the bottom edge with its own trigger and state, a fixed half or full height, and a `close` function passed to its content. Pull the handle down to dismiss; it slides for 280ms, or fades with reduced motion.
- **Empty, the state of a list with nothing in it** `empty`
  New `empty` item: an icon tile, a title, one sentence and an action row, dashed or plain, in three sizes. It never animates.
- **Eval score card** `eval-score`
  New block `eval-score`: a score card for AI evals. One 0 to 100 score made of weighted sub-scores, drawn as a half arc (or a full ring) of rounded segments that fill over a faint track in their own colour, with a rating from the thresholds you pass, a stepper between eval runs and a row per sub-score with its note, earned over max and a thin bar. Pointing at or focusing a row or a segment dims the others. Changing the run eases the arcs, bars and score together.
- **Feature Trio** `feature-trio`
  Three quiet feature cards, each a bold sentence with a muted continuation and a live product moment underneath. The first spans both columns. They rise 6px and fade in once as the section scrolls into view, 40ms apart, and are visible without JavaScript and under reduced motion. A function visual learns when its card has scrolled in, to start a count once.
- **Filter Chips, a standalone filter bar** `filter-chips`
  New component `filter-chips`: a fully controlled filter bar for lists that are not a DataTable. It edits a plain `{ fieldId: string[] }` value and filters nothing itself, so the value can live in the URL or on the server. Each field is a chip: a ghost "+ Field" while empty, "Field is Value" with a clear button once set, with stacked avatars for people. A menu per field has check rows, search past eight options, arrows, Home, End and typeahead; Backspace on a chip clears it, and Clear all appears from two active chips. `collapsed` (or a narrow container, by default) folds the empty fields into one "+ Filter" menu.
- **Floating dock, a panel pinned to a corner** `floating-dock`
  New `floating-dock` item: a floating panel pinned to one of four corners of the screen or of a parent, with a margin and the device safe area kept clear. It holds anything and stays in its corner on resize because it is anchored with CSS. Change `corner` and it is there; nothing animates.
- **Footer set** `footer-wordmark`, `footer-columns`, `footer-minimal`, `footer-status`
  Four marketing footers in one family. Footer Wordmark ends the page in the brand word set as wide as the container and cropped at the bottom edge. Footer Columns pairs the Newsletter sign-up with link columns that stay two across on a phone. Footer Minimal is one line that centres into a stack. Footer Status adds a status pill that links to your status page and an optional 30-day uptime strip. Social links are words, not platform marks. Newsletter gains a `plain` variant: the heading and the form with no section chrome.
- **Goal Rings card** `goal-rings`, `chart`
  A compact card of progress rings with a stat for each ring: swatch, label, value, goal and percent. Pointing at or focusing a ring or its stat brings that ring forward and dims the others, and the stats go under the rings on a narrow card. `Chart` rings get thinner and tighter by default (each ring at most 14px wide, gap 3), a `focused` and `onFocusChange` pair to drive the focus from outside, a `tooltip` switch, and `VIVID_COLORS` (pink-red, lime, cyan) for `barColors`.
- **Heatmap** `heatmap`
  A grid of values on two axes, such as weekday by hour or region by month, built with CSS grid and no chart library. Each cell mixes your accent into the track by its value, so it reads in light and dark, with row and column labels, a Less to More legend, empty cells for no data, and keyboard moves between cells with the row, column and value read out. Pointing at or focusing a cell rings it and brightens its two labels.
- **Hover card reachable from the keyboard** `hover-card`
  New `interactive` prop for a hover card that holds buttons or links. While the card is open and the trigger has focus, Tab moves into the card; Tab past its last control or Shift+Tab from its first returns to the page order and closes it, and there is no focus trap. Escape from inside returns focus to the trigger, and keyboard focus inside the card keeps it open. The trigger announces the card with `aria-haspopup="dialog"` and `aria-controls`, and the card is a labelled, non-modal dialog (`label` sets its name; the default is the trigger's text). Cards without the prop behave exactly as before.
- **Live activity row actions** `live-activity`
  `LiveActivity` takes `rowActions`: small controls at the right end of the row, beside the row button instead of inside it, so a capsule can carry a mute or an end button and still open into its card.
- **Live activity, a capsule for work that runs elsewhere** `live-activity`
  New `live-activity` item: a pill with a leading icon or avatar, a title, one trailing value and a status dot that opens into a card with a body and actions as one size change (the body folds open in 180ms, the row never moves). It comes with three basics: `ActivityStatus` (state with an elapsed clock), `ActivityProgress` (stages with a marker that slides in 280ms) and `ActivityCountdown` (time left with a bar of ticks that drains), plus `ActivityTicks` on its own.
- **Now Playing** `now-playing`, `live-activity`
  A music player on the Live Activity capsule. Collapsed it is a pill with cover art, title, artist, level bars and play or pause; press it and it opens into a card with a scrubber ("1:23 of 3:45" to screen readers), elapsed and remaining time, previous, next and volume. Headless: your app passes the position and the handlers, or wires one audio element with the optional useAudioPlayer hook. Space toggles play from anywhere in the card except on a button. It also works as a remote display: give `positionUpdatedAt` for state pushed from outside and the time keeps running between pushes without jumping back on a stale one. Tiles in compact, medium and large (`size="auto"` picks by container width), an empty and a pending state, optional seek (a read-only progress bar without it), volume 0 to 100 with mute, and every string in a `labels` prop.
- **Priority bars** `priority-bars`
  Priority bars is a small part: three rising bars for low, medium and high, an orange exclamation square for urgent, and three faint bars for none. It speaks its level as an image label, or stays silent when a word sits beside it.
- **Progress in segments** `progress`, `tooltip`
  `Progress` takes `segments`, a bar in parts over one `max`, such as done and in progress. Each part has a `tone` or `color` and a `label` that shows in a tooltip, `readout` writes "62%  24 of 39 issues" for the first part, and aria-valuetext lists every part. A single `value` works as before. The fills slide with the slow token and in-out easing, and nothing plays on the first render. `Tooltip` takes a `style` for its wrapper, so a trigger can be placed over a bar.
- **Question Card** `question-card`
  One quiz question to answer: single choice, multiple choice, true or false or a typed answer. The keys 1 to 9 pick a choice, Enter checks the answer, and a verdict with your explanation folds open below. Multiple choice earns partial credit, right and wrong carry a glyph as well as colour, and a polite live region says Correct or Not quite with the right answer.
- **Rain Field background** `rain-field`
  A new background: thin streaks of light falling at different speeds and lengths behind a fine dot screen, so they read as lit pixels, in your accent colour. Canvas on the shared background helpers: the dot screen is baked once and only the lit cells are drawn each frame, with no backdrop filter. Pauses offscreen and in hidden tabs; reduced motion draws one still frame.
- **Sidebar switcher shows its list open, with gradient avatars** `sidebar`, `app-shell`
  SidebarSwitcher takes `expanded` to show the workspaces open in the flow as a card instead of in a popover, and each workspace can carry a `swatch` (a gradient or image) for a square avatar. Use it for environments, projects or teams.
- **Site header, counts, badges, footer and a flat drawer** `site-header`
  A mega item takes `count` (a small muted pill) and `badge` (an accent pill such as New). A mega entry takes `footer` (a quiet row at the panel's bottom with a line of text and a link) and `drawer: "flat"`, which lists its groups with icons and counts in the mobile drawer instead of folding them. The panel now fades in without moving.
- **Social Button** `social-button`
  A sign-in button for 24 providers and your own, with an outline, a brand and an icon-only variant, the Button sizes, loading, and a verb prop. The brand look keeps to the official Google, Apple and Microsoft styles. AuthCard and SocialButtons now use it, and SocialButtons takes `variant` and `size`. The marks are Simple Icons paths (CC0).
- **Sortable, reorder a list by pointer or keyboard** `sortable`
  New `sortable` item: a vertical or horizontal list you reorder by dragging the whole row or a handle, or from the keyboard with space, arrows and escape. Every pick-up, move, drop and cancel is announced with the item name and its position. The picked-up row lifts at once and the rest slide aside, settling in 180ms. Built on dnd-kit.
- **Tabs as links** `tabs`
  `Tabs` takes `links`, and a `TabsTrigger` takes an `href`: the trigger renders as a link, so Ctrl or Cmd click opens a new tab. The list becomes a nav landmark and the current link has `aria-current="page"`; there is no tablist or tab role. `TabsList` takes `flush` so the first underline label sits on the list's edge, with the line under it starting there too.
- **Time slots for booking** `time-slots`
  New `time-slots` item: the times of one day as a list to pick from, shown in a chosen time zone with its label, booked and past times disabled, keyboard navigation and an inline Confirm. `buildSlots` makes a day of slots on the host's clock and follows clock changes. Pairs with Calendar to choose the day first.
- **Timeline Scrubber** `timeline-scrubber`
  A time axis with ticks and labels in your own unit and one marker you drag or move with the arrow keys, Page Up, Page Down, Home and End. A card sits above the marker on a stem and stays inside the track at both ends. Controlled or not, snapped to a step, with the value read out through aria-valuetext. The marker, stem and card move with a transform only, and hold still without a transition under reduced motion.
- **Agent inbox** `agent-inbox`
- **Agent Ops template** `template-agent-ops`
- **Citations for AI answers** `citations`
- **Emoji lens, a headline that turns into emoji under the pointer** `emoji-lens`
- **Gradebook and Student Progress** `gradebook`
- **Grouped list** `grouped-list`
- **Heatmap Card** `heatmap-card`
- **Live Metrics** `live-metrics`
- **Live Results** `live-results`
- **Now Playing Mix** `now-playing-mix`
- **Prompt editor with variables, ghost text and a token count** `prompt-editor`
- **Quiz Builder** `quiz-builder`
- **Quiz Player** `quiz-player`
- **Ring reel** `ring-reel`
- **Run budget and board block** `run-budget-board`
- **Run overview block** `run-overview`
- **Run trace block** `run-trace`
- **Scroll-over hero** `scroll-over-hero`
- **Share Bar** `share-bar`
- **Spend Overview template** `template-spend-overview`
- **Stream Overlay** `stream-overlay`
- **Table query builder** `table-query-builder`
- **Agent Ops dashboard is now the template** `dashboard-agent-ops`

### Changed

- **A pending approval wraps instead of cutting** `agent-monitor`
  AgentMonitor wraps a pending approval's title to two lines and gives the command its own row, up to two lines, so "Refund $49.00 to order #4812" no longer ends in an ellipsis. Other states keep the one-line strip.
- **Accordion motion and polish** `accordion`
  Accordion timing follows the motion tokens. The chevron and the fold now use the same 180ms duration and ease-out curve.
- **Activity feed motion and polish** `activity-feed`
  Activity feed names read one step larger and a status dot fades on the shared 180ms token and ease-out.
- **Agent Cursors: shared motion tokens** `agent-cursors`
  Animations now use the shared duration and easing tokens (nothing over 280ms except named canvas travel) and finish at once under reduced motion.
- **Agent Fleet: shared motion tokens** `agent-fleet`
  Animations now use the shared duration and easing tokens (nothing over 280ms except named canvas travel) and finish at once under reduced motion.
- **Agent Handoff: numbers count with the shared ticker** `agent-handoff`
  Handoff counts and spend now counts to its new value with the shared number ticker, and stays still on first render, on a poll with no change, and with reduced motion.
- **Agent Handoff: shared motion tokens** `agent-handoff`
  Animations now use the shared duration and easing tokens (nothing over 280ms except named canvas travel) and finish at once under reduced motion.
- **Agent Lanes: shared motion tokens** `agent-lanes`
  Animations now use the shared duration and easing tokens (nothing over 280ms except named canvas travel) and finish at once under reduced motion.
- **Agent Monitor: numbers count with the shared ticker** `agent-monitor`
  Cost now counts to its new value with the shared number ticker, and stays still on first render, on a poll with no change, and with reduced motion.
- **Agent Monitor: shared motion tokens** `agent-monitor`
  Animations now use the shared duration and easing tokens (nothing over 280ms except named canvas travel) and finish at once under reduced motion.
- **Agent Plan: shared motion tokens** `agent-plan`
  Animations now use the shared duration and easing tokens (nothing over 280ms except named canvas travel) and finish at once under reduced motion.
- **AI and content components use the shared motion timing** `ai-answer`, `chat-composer`, `code-block`, `data-table`, `ghost-text`, `message-actions`, `thinking-state`, `empty-states`, `run-pulse`, `tab-overload`, `tool-beam`, `text-animation-core`
  Chat and content components now share one set of motion timings: hovers fade in 120ms, rows and folds take 180ms, and the largest moves 280ms, all on the same ease-out curve. Streaming words, new steps and the composer's pops no longer carry their own durations, and the illustration loops use the shared easing.
- **AI answer citation chips are a touch larger** `ai-answer`
  The numbered citation chips in an answer now use an 11px number in a 19px chip (was 10.5px in 18px), so they stay readable when the answer is scaled down, for example in a phone-sized recording.
- **Alert motion and polish** `alert`
  Alert's dismiss button fades its hover colour on the shared 120ms token and ease-out.
- **Announcement bar motion and polish** `announcement-bar`
  Announcement bar uses the shared motion tokens for its hover and dismiss transitions.
- **Approval prompt pressed and agent colour** `approval-prompt`
  The new `pressed` prop shows the Approve or Deny button in its pressed state (scaled to 0.97), for a scripted demo that decides for the visitor. The real press already scales the same way. The requesting agent's avatar now carries that agent's colour as a border and tint, matching its node in Agent Graph.
- **Avatar motion and polish** `avatar`
  Avatar image fades and stack lift use the motion tokens (the image fade is 280ms, the stack lift 180ms), on one ease-out curve.
- **Badge motion and polish** `badge`
  Badge hover and press colours now fade over 120ms and 180ms from the motion tokens.
- **Blog grid motion and polish** `blog-grid`
  Blog grid cards fade hover colours on the shared 120ms token and ease-out.
- **Blog post motion and polish** `blog-post`
  Blog post controls name their duration and easing from the motion tokens.
- **Breadcrumb motion and polish** `breadcrumb`
  Breadcrumb links and the overflow button fade their colour over 120ms on ease-out, like every other link.
- **Calendar months nudge in the direction you page** `calendar`
  Paging months now moves the new month 8px in from the side you are heading to while it fades in (180ms), so next and previous read differently. Two months move as one block, the arrows stay still, nothing plays on first render, and reduced motion swaps at once.
- **Carousel shows part of the next slide** `carousel`
  `perView` takes a fraction such as 1.2, so the next slide peeks in and a swipe is obvious, and the new `perViewWide` sets how many show from 640px up.
- **Catalog grid motion and polish** `catalog-grid`
  Catalog grid cards press and fade on the shared motion tokens.
- **Changelog feed motion and polish** `changelog-feed`
  Changelog feed transitions use the shared motion tokens.
- **Chart value labels and bar colours** `chart`
  Bar charts can now write each bar's value above it with `valueLabels`, and give every bar its own colour with `barColors`. The labels fade in after the bars have grown, and nothing animates on the first render.
- **Chat composer sendPressed** `chat-composer`
  The new `sendPressed` prop shows the Send button in its pressed state (scaled to 0.97), for a scripted demo that sends the message for the visitor. The real press already scales the same way.
- **Checkbox motion and polish** `checkbox`
  The check and indeterminate marks pop in over 120ms on ease-out, from the motion tokens instead of Tailwind's default curve.
- **Combobox motion and polish** `combobox`
  Combobox footer buttons name their timing: 120ms and ease-out.
- **Command menu rows match the other menus** `command-menu`
  Rows are now 32px tall with an 8px radius and the highlight sits on the active row at once, like the menu and dropdown. The panel keeps its short opacity fade and uses the shared modal shadow.
- **Contact section motion and polish** `contact-section`
  Contact section fields and buttons use the shared motion tokens.
- **Context Window: numbers count with the shared ticker** `context-window`
  The used percentage and token count now counts to its new value with the shared number ticker, and stays still on first render, on a poll with no change, and with reduced motion.
- **Context Window: shared motion tokens** `context-window`
  Animations now use the shared duration and easing tokens (nothing over 280ms except named canvas travel) and finish at once under reduced motion.
- **Conversation list motion and polish** `conversation-list`
  Conversation list actions fade in on the shared motion tokens.
- **Custom cursor motion and polish** `custom-cursor`
  The cursor layer and its press scale use the 120ms token with ease-out.
- **Date picker motion and polish** `date-picker`
  Date picker uses the shared field surface and radius scale (8, 9 and 10px), and its hover colours fade over 120ms.
- **Date range picker motion and polish** `date-range-picker`
  Date range picker uses the shared field surface, and day cells and shortcuts fade over 120ms on ease-out.
- **Docs layout motion and polish** `docs-layout`
  Docs layout transitions use the shared motion tokens.
- **Docs page header motion and polish** `docs-page-header`
  Docs page header transitions use the shared motion tokens.
- **Docs Sidebar** `sidebar-docs`
  Counts next to sections and categories now roll to the new number when a filter changes them. Nothing plays on first render or when the count stays the same, and with reduced motion the number just changes.
- **Docs toc motion and polish** `docs-toc`
  Docs table of contents fades its active colour on the shared 120ms token and ease-out.
- **Dropdown timing uses the shared tokens** `dropdown`
  The chevron and panel transitions now read their duration and easing from the motion tokens, so they follow any change you make to them.
- **Error pages motion and polish** `error-pages`
  Error pages use the shared motion tokens for their buttons and links.
- **Faq section motion and polish** `faq-section`
  FAQ section folds open on the shared 180ms token and ease-out.
- **Feature grid, room for one bento visual** `feature-grid`
  Bento features take an optional `visualClassName` for the visual's frame (for example `h-48`), so one cell can show a taller preview without changing its size.
- **File drop motion and polish** `file-drop`
  File drop notes rise on the 180ms token and ease-out curve.
- **Components follow the accent colour** `ai-answer`, `avatar`, `activity-feed`, `changelog-feed`, `cta-section`, `hero`, `marketing-core`, `settings-api-keys`, `sidebar-docs`, `announcement-bar`, `combobox`, `context-window`, `thinking-state`, `tool-call-card`
  The brand highlight in these components (links, eyebrows, running states, the New tag, the accent button and bar) now comes from --su-accent, falling back to --primary, instead of a fixed indigo, sky or violet. Status colours and agent identity colours are unchanged.
- **Install no longer needs a components.json entry** `installation`
  The @some-uiux namespace is now in the shadcn CLI's own registry list, so `npx shadcn@latest add @some-uiux/<name>` works with nothing added to components.json. The manual install guide, the Install with AI prompts and the setup prompt drop that step. `npx shadcn@latest init` is unchanged and still writes both entries, which keeps older shadcn CLIs working.
- **Hero motion and polish** `hero`
  Hero's ghost icon button no longer scales on press, and its transitions use the shared motion tokens.
- **Hover card shares the floating panel look** `hover-card`
  The hover card now uses the same radius, hairline ring, shadow and 12px padding as the menu and popover.
- **Input motion and polish** `input`
  Input fields share one surface timing: 180ms for the ring and 120ms for hover, both on ease-out.
- **Leftover motion timings use the shared tokens** `agent-monitor`, `aurora`, `gradient-floor`
  Agent Monitor, Aurora and Gradient Floor now use the shared motion timings and easing curves instead of private ones. Looks and behaviour stay the same, with steadier hover and fold timing.
- **Logo cloud motion and polish** `logo-cloud`
  Logo cloud logos sit at a calmer opacity and use the shared motion tokens.
- **Marketing core motion and polish** `marketing-core`
  Marketing core helpers use the shared motion tokens.
- **Menu shares the floating panel look** `menu`
  The menu panel takes its radius, hairline ring and shadow from one shared floating surface, and its transitions use the motion tokens.
- **Notification center motion and polish** `notification-center`
  Notification center uses the shared motion tokens.
- **Onboarding checklist motion and polish** `onboarding-checklist`
  Onboarding checklist pops its done mark on the shared 280ms token.
- **Otp input motion and polish** `otp-input`
  OTP cells fade their ring on the motion tokens.
- **Password field motion and polish** `password-field`
  The reveal icon pop runs on the 120ms token.
- **Password strength motion and polish** `password-strength`
  The strength bars fill over 280ms on the in-out curve, the checklist and label use 180ms, and the one-time sheen is 280ms instead of 900ms. The demo is now a sign-up form with a prefilled account.
- **Popover shares the floating panel look** `popover`
  The popover now uses the same radius, hairline ring and shadow as the menu and hover card.
- **Progress: light-band sweep, lg size, value labels and RTL** `progress`
  The indeterminate bar is now a band of light with a glow, the bar has an 8px size, the ring takes any pixel size, and value text can go through Intl or sit on the label row with a helper line below. The fill grows from the right inside dir="rtl", and reduced motion parks the sweep mid-rail.
- **Radio group motion and polish** `radio-group`
  The radio dot and its focus ring use the same hairline ring as text fields.
- **Resizable motion and polish** `resizable`
  Resizable handles and panels name their timing: 120ms colour, 180ms size.
- **Search results motion and polish** `search-results`
  Search results rows use the shared motion tokens.
- **Segmented control motion and polish** `segmented-control`
  The segmented thumb moves over 120ms on the in-out curve, and its labels fade on ease-out.
- **Settings api keys motion and polish** `settings-api-keys`
  Settings API keys lines up the key, its scopes and its dates in columns on wide containers.
- **Settings layout motion and polish** `settings-layout`
  Settings layout fades the edges of its tab strip on a phone so the clipped tabs read as scrollable.
- **Sheet enters and leaves on the same curve** `sheet`
  The sheet now slides in over 280ms and out over about two thirds of that, on one easing in both directions, and its backdrop fades with it. Before, the exit used a slower, different curve.
- **Shimmer Text: one step in an agent status card** `shimmer-text`
  The demo puts one shimmering step label inside an agent status card with steps, elapsed time and cost, and turns plain when the step is done. The announcement pill has its own example.
- **Shine border motion and polish** `shine-border`
  Shine border fades on the 180ms token and the shared ease-out curve.
- **Sidebar docs motion and polish** `sidebar-docs`
  Sidebar docs folds and chevrons use the shared motion tokens.
- **Sidebar motion and polish** `sidebar`
  Sidebar switches between full and rail width at once and fades its labels, so no layout is animated.
- **Site footer motion and polish** `site-footer`
  Site footer links fade on the shared 120ms token and ease-out.
- **Site header motion and polish** `site-header`
  Site header's mobile drawer slides in over 280ms on ease-out and leaves in about two thirds of that.
- **Skeleton demo: a report that loads** `skeleton`
  The Skeleton page now opens with a billing report card that loads and resolves into the finished card without moving anything, with a Reload button to replay it.
- **Skeleton motion and polish** `skeleton`
  The skeleton fade uses the 180ms token and ease-out instead of a fixed 220ms.
- **Skill chips compact on narrow widths** `chat-composer`
  Under 420px the `ComposerSkills` chips use less padding, a 6px gap and a smaller bracket glyph, so the command names fit two to a row on a phone.
- **Slider motion and polish** `slider`
  Slider thumb and track transitions use the motion tokens.
- **Stats band motion and polish** `stats-band`
  Stats band uses the shared motion tokens.
- **Stepper motion and polish** `stepper`
  The stepper connector fills over 280ms on the in-out curve, and the step dots fade on the tokens.
- **Tabs motion and polish** `tabs`
  Tab indicators and panels use the motion tokens; the panel focus ring is 2px away like every other control.
- **Tag motion and polish** `tag`
  Tag hover and select colours fade over 120ms on ease-out.
- **Team grid motion and polish** `team-grid`
  Team grid cards use the shared motion tokens.
- **Template docs site motion and polish** `template-docs-site`
  Docs site template uses the shared motion tokens.
- **Textarea motion and polish** `textarea`
  Textarea uses the shared field surface timing.
- **Theme toggle motion and polish** `theme-toggle`
  The theme reveal runs 280ms on ease-out (it was 450ms), and the icon morph no longer shrinks below 90%.
- **Theme Toggle: reveal across a real page, 280ms** `theme-toggle`
  The demo shows the toggle in the header of a small product page that owns its theme, so you see the reveal run across real content. The reveal now defaults to 280ms; pass duration for a longer one.
- **Timeline scrubber motion pass** `timeline-scrubber`
  The marker gets a soft halo while you hold it, a faint ghost dot follows the mouse to show where a click lands, and the card fades in on a click or key move. Opacity and transform only, on the existing tokens, and none of it plays under reduced motion.
- **Toast matches the floating panels** `toast`
  The toast uses the shared floating surface: same radius, hairline ring, shadow and 12px padding. It still enters and leaves from the bottom edge.
- **Toggle group motion and polish** `toggle-group`
  Toggle group buttons fade their colour on the 120ms token.
- **Trace Waterfall: shared motion tokens** `trace-waterfall`
  Animations now use the shared duration and easing tokens (nothing over 280ms except named canvas travel) and finish at once under reduced motion.
- **Uptime bar motion and polish** `uptime-bar`
  Uptime bar has a quiet option that softens the up days so trouble stands out.
- **Used for, What it handles, States and Works with on every page** `agent-graph`, `agent-lanes`, `tool-call-card`, `context-window`, `trace-waterfall`, `agent-monitor`, `agent-fleet`, `agent-handoff`, `agent-cursors`, `agent-plan`, `ai-answer`, `message-actions`, `chat-composer`, `conversation-list`, `ghost-text`, `thinking-state`, `avatar`, `data-table`, `uptime-bar`, `animated-number`, `badge`, `tag`, `card`, `kbd`, `code-block`, `separator`, `resizable`, `progress`, `accordion`, `skeleton`, `spinner`, `status-dot`, `shine-border`, `custom-cursor`, `parallax-card`, `fan-stack`, `button`, `dropdown`, `menu`, `segmented-control`, `theme-toggle`, `toggle-group`, `user-menu`, `input`, `textarea`, `select`, `combobox`, `checkbox`, `radio-group`, `switch`, `slider`, `file-drop`, `date-picker`, `date-range-picker`, `otp-input`, `password-field`, `password-strength`, `time-slots`, `dialog`, `sheet`, `alert`, `command-menu`, `popover`, `hover-card`, `tooltip`, `toast`, `tabs`, `stepper`, `breadcrumb`, `pagination`, `catalog-grid`, `hero`, `sidebar`, `app-shell`, `error-pages`, `testimonials`, `team-grid`, `notification-center`, `activity-feed`, `onboarding-checklist`, `setup-wizard`, `cookie-consent`, `template-saas-landing`, `template-app-dashboard`, `template-docs-site`, `auth-card`, `settings-layout`, `site-header`, `site-footer`, `announcement-bar`, `logo-cloud`, `feature-grid`, `stats-band`, `cta-section`, `faq-section`, `newsletter`, `contact-section`, `blog-grid`, `blog-post`, `changelog-feed`, `search-results`, `empty-states`, `run-pulse`, `tool-beam`, `prompt-to-team`, `model-reel`, `model-orbit`, `tab-overload`
  Every component, block and illustration page now says what it is used for, six things it handles, how each state moves with the real timing, and which other items it works with. Each page loads only its own text.
- **User menu looks and moves like the other menus** `user-menu`
  The panel uses the shared floating surface, and the phone bottom sheet now enters over 280ms and leaves over about two thirds of that. The docs demo is a realistic app header with a deployments list.
- **A plan button that posts a form**
- **A rel on pricing buttons**
- **Activity stack, many agents at a glance**
- **Activity stack**: label, pause on interact, announce.
- **Agent activities, capsules for running agents**
- **Agent Landing template**
- **Agent launcher block**
- **Call overlay, live levels and transcript**
- **Dither charts**
- **Event calendar**
- **Finished runs can say Done quietly**
- **Media dock, a floating player you can drag**
- **Page Header icon tile and segmented progress**
- **Page Header tabs line up with the title**
- **PiP video card for the media dock**
- **Prose Diff read-only mode and collapsed unchanged text**
- **Task detail drawer**
- **Task drawer fits your vocabulary**
- **Agent activity globe redesign**
- **Agent board hides empty columns**
- **Agent builder gets a two column layout**
- **Agent builder motion and polish**
- **Agent health motion and polish**
- **Agent Memory**: quieter rows.
- **Agent ops page fills its columns and reads cleaner**
- **Agent run pivot motion and polish**
- **Agent Tree**: shared motion tokens, demo opens mid-run.
- **Agent Tree**: spend counts with the shared ticker.
- **Ai service status motion and polish**
- **Autonomy Dial**: shared motion tokens, rotating needle.
- **Branch Conflicts**: scroll cue on narrow screens.
- **Branch Graph**: shared motion tokens.
- **Changelog timeline motion and polish**
- **Computer use viewer motion and polish**
- **Document extract motion and polish**
- **Eval Suite**: numbers count with the shared ticker.
- **Eval Suite**: shared motion tokens.
- **EventCalendar events drop the coloured side stripe**
- **Heatmap card row labels follow a translucent surface**
- **Help center motion and polish**
- **Hero product motion and polish**
- **Hero Statement leads with the product**
- **Inline Diff reads calmer**
- **Knowledge sources motion and polish**
- **Logo marquee motion and polish**
- **Map view motion and polish**
- **Metric card can leave out its menu**
- **Model Arena**: steady card height, word count.
- **Node graph editor demo fits its canvas**
- **Node graph editor fits whole on a phone**
- **Node graph editor motion and polish**
- **Pricing calculator motion and polish**
- **Pricing card motion and polish**
- **Pricing faq motion and polish**
- **Pricing plans motion and polish**
- **AI components use the shared motion timing**
- **More blocks on shared timing, calmer map labels**
- **Polish for writing, diff, citations and maps**
- **Screen chat composer lines up with the messages**
- **Screen chat demo opens on a finished exchange**
- **Screen chat motion and polish**
- **Task detail motion and polish**
- **Task Flow** `task-flow`
  Finished scene at rest.
- **Team list motion and polish**
- **Team showcase motion and polish**
- **Team Showcase**: real photos and quieter cards.
- **Testimonials carousel motion and polish**
- **Testimonials Quote**: company, context and metrics.
- **Testimonials stage motion and polish**
- **Usage Meter**: numbers count with the shared ticker.
- **Usage Meter**: one accent family.
- **Webhooks motion and polish**
- **Workflow builder motion and polish**
- **Activity stack clock keeps ticking**
- **Activity stack**: stale open id, cancelled with actions, dismiss reason.
- **Adapters pass strict index**
- **Agent globe passes strict index**
- **Agent health and agent run pivot pass strict index**
- **Agent tree passes strict index**
- **Branch graph and branch conflicts pass strict index**
- **Changelog timeline passes strict index**
- **Citation chip digit is larger**
- **Context treemap passes strict index**
- **Diff helpers compile under noUncheckedIndexedAccess**
- **Document extract passes strict index**
- **Kanban board compiles under noUncheckedIndexedAccess**
- **Kanban compiles under noUncheckedIndexedAccess**
- **Map view passes strict index**
- **MCP servers, rows follow their own width**
- **Model arena passes strict index**
- **More blocks pass strict index**
- **More components pass strict index**
- **Operations blocks pass strict index**
- **Page header compiles under strict indexing**
- **Page header, the primary action keeps its label on phones**
- **Pricing blocks pass strict index**
- **More illustrations compile under noUncheckedIndexedAccess**
- **Prose Diff and Change Summary compile under noUncheckedIndexedAccess**
- **Task detail compiles under noUncheckedIndexedAccess**
- **Task drawer names, contrast and edge**
- **Team showcase and testimonials stage pass strict index**

### Fixed

- **Agent fleet no longer crashes on an agent without a known state** `agent-fleet`
  Opening the tree of an agent whose sub-agents had no `state`, or a state outside `queued`, `running`, `waiting`, `done`, `failed` and `stopped`, threw React error 130 (element type undefined) and blanked the page, because the state pill looked its icon up by state. Such an agent is now drawn as queued, in the pill, the card's accessible name and the sub-agent counts. Agents without `tools` were never the cause and open as before.
- **Agent fleet passes strict index** `agent-fleet`
  The agent fleet now type-checks in apps that turn on `noUncheckedIndexedAccess`. Behaviour and props are unchanged.
- **Agent graph passes strict index** `agent-graph`
  The agent graph and its layout, routing and pulse code now type-check in apps that turn on `noUncheckedIndexedAccess`. Behaviour and props are unchanged.
- **Agent handoff passes strict index** `agent-handoff`
  The agent handoff now type-checks in apps that turn on `noUncheckedIndexedAccess`. Behaviour and props are unchanged.
- **Approval history wraps instead of cutting** `approval-prompt`
  A decided row in the approval history wraps its title onto a second line instead of cutting it off, so a narrow column still shows what was approved.
- **Avatar compiles under noUncheckedIndexedAccess** `avatar`
  The initials helper no longer reads a word without checking it, so `avatar` type-checks in apps that turn on `noUncheckedIndexedAccess`. The initials are the same as before.
- **Backgrounds compile under noUncheckedIndexedAccess** `aurora`, `cube-field`, `dither-field`, `flickering-grid`, `gradient-floor`, `grid-pattern`, `node-field`, `backgrounds-core`
  The animated backgrounds and their shared helpers no longer read an array or typed-array slot without checking it, so they type-check in apps that turn on `noUncheckedIndexedAccess`. Nothing draws or moves differently.
- **Calendar keeps a range whole across blocked days** `calendar`
  A blocked day inside a selected range, such as a weekend, is now muted in the band without the strikethrough, so the range reads as one piece. Blocked days outside a range keep their strikethrough.
- **Catalog grid passes strict index** `catalog-grid`
  The catalog grid now type-checks in apps that turn on `noUncheckedIndexedAccess`. Behaviour and props are unchanged.
- **Chart compiles under noUncheckedIndexedAccess** `chart`
  Chart, its helpers and the sparkline now type-check in apps that turn on `noUncheckedIndexedAccess`. Every array lookup is guarded or narrowed; nothing renders differently and the props are the same.
- **Content core passes strict index** `content-core`
  The shared content helpers and prose pieces now type-check in apps that turn on `noUncheckedIndexedAccess`. Behaviour and props are unchanged.
- **Context window bar moves with its numbers** `context-window`
  The bar used to snap to each new size while the percentage rolled. Segments now slide to their new span in 280ms (in-out), together with the warn and full ticks, the percentage and the legend values, and the hatched reserve keeps its stripes. A change of state no longer moves the legend: its row keeps its height and the words fade in over 120ms. When the conversation is summarised its row stays and only the label swaps. The cell view changes colour in 120ms with no stagger.
- **Context window passes strict index** `context-window`
  The context window now type-checks in apps that turn on `noUncheckedIndexedAccess`. Behaviour and props are unchanged.
- **Core lib passes strict index** `some-uiux-core`, `some-uiux-icons`, `motion`
  The run store, status helpers, icon lookups and motion helpers now type-check in apps that turn on `noUncheckedIndexedAccess`. Behaviour and props are unchanged.
- **Dither Field redraws a picture without reloading it** `dither-field`
  In picture mode, changing `cell`, `levels` or `blur` used to fetch and decode the whole picture again each time, so dragging a slider over a phone photo stalled. The picture is now decoded once, a copy of at most 2560 px is kept, and a change redraws at most once per frame.
- **Illustrations compile under noUncheckedIndexedAccess** `empty-states`, `run-pulse`, `tool-beam`, `model-orbit`, `tab-overload`, `illustrations-core`
  The shared helpers and the illustrations no longer read an array or typed-array slot without checking it, so they type-check in apps that turn on `noUncheckedIndexedAccess`. `illustrations-core` gains `hueAt` (the agent palette colour for a slot, wrapping around) and `nth` (an index the caller knows is in range). Nothing draws or moves differently.
- **Indeterminate progress ships its keyframes** `some-uiux-core`, `progress`
  The some-uiux-core css now includes the su-sweep and su-sweep-rtl keyframes, so an installed Progress with no value moves instead of sitting still. A test keeps some-uiux-core in step with the stylesheet from now on.
- **Marketing helpers pass strict index** `marketing-core`, `marketing-2b-core`, `testimonials`
  The stats parser, masonry columns and testimonials now type-check in apps that turn on `noUncheckedIndexedAccess`. Behaviour and props are unchanged.
- **Menus and popovers place correctly inside a sheet** `some-uiux-floating`
  `useFloating` now takes the origin of a transformed ancestor into account (a sheet dialog always carries a `translate`), so a dropdown, menu or popover opened inside a side sheet lands on its trigger instead of far to the right.
- **More components pass strict index** `agent-cursors`, `agent-lanes`, `agent-monitor`, `ai-answer`, `chat-composer`, `code-block`, `command-menu`, `message-actions`, `thinking-state`, `typewriter`, `uptime-bar`
  These components now type-check in apps that turn on `noUncheckedIndexedAccess`. Behaviour and props are unchanged.
- **Narrow graph names wrap instead of being cut** `agent-graph`
  On a phone-width AgentGraph the node names wrap to two lines at their own words, and the leaf columns are a little wider, so "Policy lookup" and "Escalation" are no longer cut to "Policy lo…" and "Escalati…".
- **Segmented control passes strict index** `segmented-control`
  The segmented control now type-checks in apps that turn on `noUncheckedIndexedAccess`. Behaviour and props are unchanged.
- **Settings, sidebar, app shell and chat list pass strict index** `settings-license-key`, `settings-notifications`, `sidebar`, `app-shell`, `conversation-list`
  These blocks now type-check in apps that turn on `noUncheckedIndexedAccess`. Behaviour and props are unchanged.
- **Sidebar counts group thousands** `sidebar`
  A count on a sidebar row reads 1,284 instead of 1284, in a fixed locale so the server and the client agree.
- **Site header passes strict index** `site-header`
  These blocks now type-check in apps that turn on `noUncheckedIndexedAccess`. Behaviour and props are unchanged.
- **Slider thumb blocks browser gestures itself** `slider`
  The thumb now sets its own `touch-action: none` and the track turns off the touch callout, so Safari on iPhone no longer depends on the parent for a finger drag, and a drag is not taken for a page scroll.
- **Small controls pass strict index** `combobox`, `date-picker`, `date-range-picker`, `file-drop`, `menu`, `password-strength`, `radio-group`, `resizable`, `shine-border`, `slider`, `stepper`, `tabs`, `tag`, `toggle-group`, `user-menu`
  These controls now type-check in apps that turn on `noUncheckedIndexedAccess`. Behaviour and props are unchanged.
- **Stable activity clock and an idempotent core install** `live-activity`, `some-uiux-core`
  `ActivityStatus` and `ActivityCountdown` no longer restart their one second interval when a new `Date` of the same instant arrives on every render. Installing any item that depends on `some-uiux-core` no longer appends the `@property --su-fade-l` and `--su-fade-r` rules to your CSS again each time: the two lengths are registered from `lib/some-uiux/utils.ts` instead, and the edge fade rule and keyframes stay keyed, so a repeat install is a no-op. If you already have repeated copies, delete all but one, or all of them.
- **Trace waterfall passes strict index** `trace-waterfall`
  The trace waterfall now type-checks in apps that turn on `noUncheckedIndexedAccess`. Behaviour and props are unchanged.
- **Trace waterfall title no longer collapses on a narrow screen** `trace-waterfall`
  At about 390px the header title shrank to a single letter while the filters and search kept their width. The title now has its own row below a container width and truncates with an ellipsis, with the full text in its tooltip and accessible name, and the controls wrap under it.

## 0.9.2 (2026-11-11) - CLI and motion

A some-uiux CLI that installs items with one short command and teaches coding agents how to use the kit, plus Fan Stack, an assistant avatar slot in Chat app, and calmer motion for Agent Graph and Tool Call Card. The site itself now runs on Astro.

### Added

- **Fan Stack** `fan-stack`
  A stack of cards that fans out like a hand of playing cards on hover or keyboard focus and folds back when you leave. A tap toggles it on touch, each card is a slot for an image or any node, and spread and gap are props. Transform only, with a short stagger, and it shows the final state at once under reduced motion.
- **some-uiux CLI 0.2: agent skills** `docs-install`
  `npx shadcn@latest skill` teaches your coding agent some-uiux: a skill in .claude/skills/some-uiux with the live catalog, theming, patterns and motion notes, plus a section in AGENTS.md. `--client all` adds Cursor, Copilot, Windsurf and Codex, `--global` installs it for every project, and `init` offers it.
- **some-uiux CLI, npx shadcn@latest add** `docs-install`
  A short install command: `npx shadcn@latest add breadcrumb`. The new `some-uiux` package wraps the shadcn CLI. `init` adds the registry to components.json, `add` passes shadcn flags through, `list` and `search` show the items, `mcp` prints the MCP server config, and `--dry-run` prints the shadcn command without running it. Docs Install gets an optional `alt` tab for a command of your own, and every install block on this site shows the some-uiux command next to npm, pnpm, yarn and bun.

### Changed

- **Agent Graph motion** `agent-graph`
  Agent Graph moves by the kit's motion rules. `intro` now defaults to `false`, so the graph is simply there on first render; pass `intro="grow"` for the reveal from You outward, or `"fade"`. A node that joins grows from 0.9 instead of 0.2, a node that leaves fades to 0.9 instead of shrinking to nothing, and both take the motion tokens. The halo flare when a message arrives is shorter and fades instead of blurring, hovering a node no longer scales it, the live dot in the header no longer pings, and with reduced motion joins appear at once.
- **Install blocks lead with the some-uiux CLI** `docs-install`
  Every install block on this site now shows `npx shadcn@latest add <name>` first, through your package manager (`pnpm dlx`, `yarn dlx`, `bunx --bun`), and the plain shadcn command sits one tab away. The home page types the same command. Docs Install gets a `commands` prop for a CLI of your own per package manager, and `runWith(pm, command)` builds one.
- **Tool call card motion** `tool-call-card`
  A call that finishes now draws its check, and a failed call shakes once and draws the X. The arguments and result fold open and closed instead of jumping, and so do the calls inside a Tool Call Group. Nothing plays on first render or while the clock ticks, and reduced motion makes every change instant.
- **Chat app assistant avatar slot**

## 0.9.1 (2026-11-09) - Agents, ops and pricing

Two days of building on the early access release. New blocks for running AI products: Agent Builder, Agent Health, Agent Run Pivot, AI Service Status, Document Extract, Webhooks, the Workflow and Node Graph editors and a Pricing Calculator; new pieces like Uptime Bar, Notification Center, onboarding and setup flows and three templates, and an Activity Feed with unread state; plus calmer motion, better accessibility and a What's new page.

### Breaking

- **Testimonials and Team Grid** `testimonials`, `team-grid`
  The Testimonials masonry grid and the Team Grid cards and compact tiles share a section shell (TestimonialsSection, TeamSection) that the other layouts build on.

  Migration: The `variant` prop is gone from the layouts that moved out. Replace `<Testimonials variant="carousel" />` with `<TestimonialsCarousel />` from testimonials-carousel, `<Testimonials variant="single" />` with `<TestimonialsQuote />` from testimonials-quote, and `<TeamGrid variant="list" />` with `<TeamList />` from team-list. Their other props are unchanged.

### Added

- **Activity Feed** `activity-feed`
  A timeline of what people and agents did, in Blocks > Application. Days group the list, filters narrow it by who and by type, and rows open to show a diff summary or a tool call. New events that arrive while you are scrolled wait behind an "N new" pill.
- **Alert: an inline callout with four tones** `alert`
  `Alert` is an inline callout for a message about the page or form it sits in. Info, success, warning and danger each have one signal, the icon, so the card stays neutral. It takes an optional title, one action and a dismiss button, and uses role=alert for warning and danger and role=status for the others.
- **Backgrounds keep your copy readable with focus** `dot-spotlight`, `signal-lines`, `aurora`, `node-field`, `perspective-grid`, `grid-pattern`, `dither-field`, `flickering-grid`, `cube-field`, `gradient-floor`
  Every background takes `focus`: `"center"` fades the pattern out in an ellipse behind a centred block such as a hero, `"band"` clears a stripe through the middle, and `"none"` (the default) leaves it as it was. It stacks with `mask`, so body copy stays at AA contrast over lines, grids, nodes and cubes. The demos now fill their preview frame and use `focus="center"`.
- **Changelog Releases view, entry badges and a neutral callout** `changelog-feed`, `content-core`
  `ChangelogReleases` makes the release the unit: a header with the version, date, title and summary, a sticky rail on wide screens, and changes grouped by type with a quiet list of names. Entries gain `badge`, `note` and `flags`, and content callouts a `neutral` tone.
- **Chart** `chart`
  Line, bar (grouped or stacked), area and sparkline in plain SVG with no chart library, in Base > Data display. Axes, grid, a tooltip you can reach with the arrow keys, legend buttons that toggle series, an empty state and a hidden data table for screen readers.
- **Code Block** `code-block`
  A block of code with syntax colours, a copy button, a filename and language label, line numbers, highlighted lines, a wrap toggle and a fold for long output. The colours come from a small built-in tokenizer with no dependency, so it renders the same on the server, in the browser and on Cloudflare Workers, and a `highlight` prop takes your own highlighter such as Shiki.
- **Conversation List** `conversation-list`
  A chat history list for a sidebar, in Chat: search, pinned chats, groups for today, yesterday and earlier, inline rename and a row menu with pin, rename and delete. One tab stop with arrow-key navigation, F2 to rename and Delete to remove.
- **Cookie Consent** `cookie-consent`
  A consent banner with Accept all, Reject all and Customize, and a preferences dialog with a switch per category, in Blocks > Application. Rejecting is exactly as easy as accepting, the choice is saved and reported to your code, and the banner never blocks the page or traps focus.
- **Gradient Floor** `gradient-floor`
  A lit floor that rises from the bottom edge of a hero or a scene. Two soft gradient layers drift and breathe in your accent colours, and `pulse(x)` sends a wave across it, from a ref or from any piece with `pulseGradientFloors`. It takes `color`, `height`, `speed`, `intensity` and `channel`, pauses offscreen, and holds a still floor for reduced motion.
- **Gradient Text** `gradient-text`
  Text filled with a slowly flowing gradient, alone or in a gradient-border chip. It uses theme colours by default, takes `colors`, `speed`, `motion` (enter, hover, loop, none) and `pill`, and holds still for reduced motion.
- **Hover card: a preview that waits for the pointer to rest** `hover-card`
  `HoverCard` opens a preview card after the pointer rests on a link (500 ms by default) or at once when focus lands on it, stays open while you move into the card, and closes on Escape or an outside tap. On a touch screen the first tap opens the card and holds the link back, and a second tap follows it.
- **Inline previews in the Catalog Grid** `catalog-grid`
  A CatalogItem can set `inline` to render its `preview` in the card itself, unscaled, instead of as a scaled overlay. `preview` now receives `{ live }`: it is false for the poster (and always on touch screens, Save-Data and reduced motion) and true once the card goes live, so text samples show their finished state as the poster and play only when live.
- **Motion** `motion`
  One shared set of motion for state changes: duration and easing tokens (`MOTION`, `EASE`) and helpers for a status icon that draws, shakes or pulses (`usePlay`), a fold (`Fold`), rows that slide in and collapse out (`useMotionList`, `RowShell`), a counting number (`TickNumber`) and a value that flashes (`Flash`, `SwapText`). It moves transform and opacity, and reduced motion makes every change instant.
- **Notification Center** `notification-center`
  A bell with an unread count and a panel of notifications, in Blocks > Application. Tabs split All, Mentions and Agents; days group the list; agent runs show their state with inline Approve and Open actions. It is controlled (`items`, `onRead`, `onAction`, `onLoadMore`), reads new items out through a live region, and opens as a full-height sheet on phones.
- **Onboarding Checklist** `onboarding-checklist`
  A compact first-run card for a dashboard corner, in Blocks > Application. It shows a count and progress bar, steps that are done, current, available or locked with the reason, a call to action and an optional how-to on each, snooze and dismiss, and a short completion message that holds still when reduced motion is on. Controlled: you own which steps are done.
- **Resizable panels with keyboard handles and saved sizes** `resizable`
  `ResizablePanelGroup`, `ResizablePanel` and `ResizableHandle` split an area into panels you size by dragging a divider. Each divider is a focusable separator: arrows move it 1% (10% with Shift), Home and End go to a panel's limits, Enter collapses or reopens a collapsible panel and a double click resets the layout. Panels take min and max sizes, groups nest to split both ways, and `storageKey` remembers the sizes between visits.
- **SaaS Landing, App Dashboard and Docs Site templates** `template-saas-landing`, `template-app-dashboard`, `template-docs-site`
  Three whole pages built only from the blocks, each one registry item and one install: a SaaS landing page (announcement bar, header, hero, logos, features, stats, pricing, testimonials, FAQ, call to action, footer), an app dashboard on the App Shell, and a docs site with a search home and docs pages. Demo brand and copy for a fictional product, plain arrays at the top of each file.
- **Setup Wizard** `setup-wizard`
  A multi-step setup built on the Stepper, in Blocks > Application. Each step validates before Next, optional steps can be skipped, a review step comes before the end, and a success state closes the flow. Focus moves to the step heading on every change, Enter in a field advances, and the current step can be kept in the URL. Works in a page or in a dialog.
- **Sheet: a panel from any edge, and a bottom drawer you drag down** `sheet`, `sidebar`
  `Sheet` slides in from the left, right, top or bottom on the native dialog element, with a focus trap, Escape, a click on the backdrop, a locked page scroll, focus returned to the trigger and an exit animation (opacity only under reduced motion). The bottom edge is a drawer with a handle: pull it or its header down past 30% of its height, or flick it, to close. The Sidebar's mobile menu is now a left Sheet instead of its own copy of this code.
- **Sidebar folding: offcanvas mode, no-flash boot, hover flyouts** `sidebar`, `sidebar-docs`, `docs-page-header`, `popover`
  `collapsible="offcanvas"` hides the desktop sidebar fully instead of the icon rail: the width animates to 0, the content slides out at a fixed width, and the hidden panel is inert. `SidebarReveal` brings it back from beside the content. `sidebarBootScript(keys)` in a `<head>` script applies a remembered collapse before the first paint, so a server-rendered page doesn't flash open. SidebarTrigger takes `labels` ({ collapse, expand }) for a state-aware name and tooltip and `look` ("field" for a search row, "float" for a button fixed over the page; collapsed it shows panel-left-open), and keeps its tooltip while expanded. Rail flyouts now open on hover (without moving focus) as well as on click. A provider nested in another sidebar's layout takes Cmd/Ctrl+B only while focus is inside it. Docs Sidebar adds `searchLeading` and a 36px search field, Docs Page Header adds `breadcrumbLeading`, and Popover adds `focusOnOpen`.
- **Site Header actions slot and optional search button** `site-header`
  Site Header takes `search.button: false` to drop the search button from the bar (the drawer keeps its Search row, and the shortcut stays yours to bind), and `actions`: icon buttons (a GitHub link, notifications) that sit right after the theme toggle in the same spacing, so they line up with search, the toggle and the avatar.
- **Social links detect their platform** `team-grid`, `site-footer`
  Paste a Discord, X, GitHub, LinkedIn, YouTube, Bluesky, Threads, Instagram, Facebook, TikTok, Telegram, Reddit or Medium link and the icon and the accessible name ("Ada Park on Discord") follow from the URL; mailto: is Email and anything else a Website. `kind` is now optional on Team Grid, Team List and Team Showcase `links` and on Site Footer `socials`, and an explicit kind, label or icon still wins. One shared `socialOf` helper.
- **startComplete for text animations** `token-stream`, `decode-text`, `typewriter`
  Token Stream, Decode Text and Typewriter take `startComplete`: they show their finished text first (the whole reply, the decoded value, the first phrase) and then play from there on `loop`. Use it for posters, cards and previews, where a frozen first frame would read blank.
- **Tab Overload** `tab-overload`
  A small stack of overlapping browser windows for a 4:3 feature or bento card. The window under the pointer comes forward; left alone, the highlight drifts from one to the next. It takes `windows`, `active`, `cycle`, `interval` and `color`, scales with its card, and holds still for reduced motion.
- **Textarea: grows with its text and counts characters or words** `textarea`
  `Textarea` is a multi-line field in the look of Input. With `autosize` it grows from `minRows` up to `maxRows`, then scrolls. `count` shows characters or words under the field, `limit` is a soft limit that turns the counter red and marks the field invalid, and `maxLength` is a hard one the browser enforces. `remaining` shows what is left. The counter is part of the field's description and is read out only when you near, reach or pass the limit, not on every key.
- **Uptime Bar: day by day status for one service** `uptime-bar`
  New component `UptimeBar`: one row of day bars (operational, degraded, outage, no data) with the uptime percent, a tooltip on hover or focus, one tab stop with Left, Right, Home and End to inspect days and Enter to select one, and a screen reader summary worked out from the data. The bars thin out on a narrow container and never scroll the page.
- **User Menu compact avatar** `user-menu`
  User Menu takes `compact`: a 24px avatar in a 32px hit area, so it sits at the size of the icon buttons beside it in a header instead of looking larger than them.
- **Variants and colours** `button`, `badge`, `tag`, `alert`, `status-dot`, `progress`, `switch`, `checkbox`, `segmented-control`, `variants`, `theming`
  Recolour a region with `--su-accent` and `--su-accent-foreground`, which Button, Progress, Switch, Checkbox, Segmented Control and the accent tone follow (unset, they use `--primary`). Alert and Status Dot take a `tone`, Segmented Control takes `neutral` or `accent`, and each core component exports its look as a cva map such as `buttonVariants`. A new Variants and colours guide shows how to add a variant of your own.
- **What's new page**
  A new page at `/new` lists every recently added component, block and template, newest first, grouped by week or release, each with a live preview. Filter by kind (Components, Blocks, Templates), or switch to Updated to see what changed; the filters live in the URL so a view can be shared. The sidebar's What's new button and the landing page's New link open it, and `/new/feed.xml` is an Atom feed of the same list.
- **Agent Builder** `agent-builder`
  Configure, test and publish one agent.
- **Agent Health** `agent-health`
  Is this agent OK, and what next.
- **Agent Run Pivot** `agent-run-pivot`
  A pivot explorer for agent runs.
- **Agent Terminal** `agent-terminal`
- **AI Service Status** `ai-service-status`
  Uptime, response time and incidents for AI services.
- **Artifact canvas** `artifact-canvas`
  The panel beside a chat for what the agent made.
- **Changelog Timeline block** `changelog-timeline`
- **Computer Use viewer** `computer-use-viewer`
  Watch an agent drive a screen.
- **Document Extract** `document-extract`
  Typed fields from a document, each linked to its source.
- **Knowledge Sources** `knowledge-sources`
- **Node graph editor** `node-graph-editor`
  A node graph for AI pipelines.
- **Pricing Calculator** `pricing-calculator`
  Sliders, a plan that fits and a live total.
- **Prompt Keyboard** `prompt-keyboard`
- **Task Flow** `task-flow`
- **Webhooks** `webhooks`
  Endpoints, deliveries and a payload inspector.
- **Workflow builder** `workflow-builder`
  An editable canvas for agent workflows.
- **Writing Assistant** `writing-assistant`

### Changed

- **Accent follows --su-accent** `shine-border`, `parallax-card`, `content-core`, `aurora`, `gradient-floor`, `agent-lanes`, `tab-overload`, `catalog-grid`, `variants`, `theming`
  Shine Border, Parallax Card, Content Core (Prose), Aurora, Gradient Floor, Agent Lanes, Tab Overload and Catalog Grid used a fixed indigo as their default accent. They now read `--su-accent` and fall back to the same indigo, so nothing changes until you set it, and setting it on any ancestor recolours them.
- **Activity Feed tracks unread** `activity-feed`
  The feed keeps read state. Unread rows carry a dot, the header counts them and Mark all read clears the dots with a short sweep, then reads "All caught up". Type tabs with counts replace the type chips. Avatars carry a type badge, rows are one sentence with a muted project and snippet line, and opening a row shows the full snippet in place. New items wait behind an "N new updates" pill with `holdNew`. New props: `typeMeta`, `onMarkRead`, `onMarkAllRead`, `holdNew`; new item fields: `unread`, `project`, `snippet`. Existing props keep working.
- **Agents and chat blocks: one signal per state, each fact once** `agent-monitor`, `agent-fleet`, `agent-handoff`, `tool-call-card`, `thinking-state`, `trace-waterfall`, `context-window`
  A failed Agent Monitor shows the badge and one red line, not a box, a red step and a red bar. Agent Fleet counts the agents that run in its header (not their sub-agents) and a running row shows the badge without a spinner; Agent Handoff does the same. A Tool Call Group keeps "1 failed" in the quiet ink. Thinking State counts a source once when a step searched it and a later step read it (the header said 7 where the answer listed 5). Context Window says what is left once and drops the repeated thresholds. Trace Waterfall puts a duration label before the bar when it would run into the edge fade.

  Trace Waterfall clips its axis and frame, so the brush and the tick labels no longer widen the page. Thinking State shows its own label in the header while it is open and a step runs, so a step title is not shown twice.
- **API keys: environments, idle keys, inline create and hold to revoke** `settings-api-keys`
  `ApiKeysSettings` gains an optional live or test `env` per key with a badge and a filter, idle keys marked "Idle, used 41 days ago" after `idleAfterDays` (default 30) with a hint to revoke, a create form that unfolds in the list and still shows the secret once, an expandable row with created by, last used from and a usage sparkline, and hold to revoke (mouse, touch or Space/Enter; reduced motion gets a confirm step). Existing props keep working; `onCreate` also receives `environment` when you pass `environments`.
- **Better examples for Team Grid and Testimonials** `team-grid`, `testimonials`
  New `spacing="tight"` option trims the section padding inside a page or a frame. Team Grid cards are now equal height and no longer grow when hovered, so the grid does not jump. The examples use balanced fictional quotes from agent-product teams, without star ratings, and a team with matching bios and links.
- **Calmer hero and catalog motion** `hero`, `catalog-grid`
  Hero word rotation is off by default (`rotateAuto` turns it on). Catalog cards press to .97, and the grid fades in with a shorter, capped stagger.
- **Calmer motion: matching exits, less movement on everyday controls** `tooltip`, `popover`, `hover-card`, `menu`, `combobox`, `dropdown`, `dialog`, `toast`, `user-menu`, `command-menu`, `button`, `segmented-control`, `radio-group`, `checkbox`, `password-strength`, `shine-border`, `tool-call-card`
  Tooltip, Popover, Hover Card, Menu, Combobox, User Menu, Dialog and Toast now fade out the way they fade in, in the same direction, instead of vanishing. Tooltips fade only (no travel) and reopen at once when you move along a toolbar. Menus and the Command Menu no longer glide the highlight, stagger the rows or tween the list height. Buttons no longer lift on hover and shrink to .97 while pressed. Segmented Control moves its thumb once, in 120ms. Nothing scales from below .9, the overshoot curve is gone, and the stray easing curves now follow `--su-ease-out`, `--su-ease-in`, `--su-dur` and `--su-dur-fast` (with the old values as fallbacks). Shine Border now runs on hover by default (set `mode="continuous"` to loop), and Tool Call Card renders once a second while a call runs instead of ten times.
- **Chart gains a bare mode and a fluid sparkline** `chart`, `stats-band`
  Chart takes `bare` for a compact strip with no axes, and Sparkline takes `fluid` to fill its container and `baseline` for a faint floor. Stats Band's trend now draws with Sparkline.
- **className now beats built-in classes** `some-uiux-core`
  `cn` is now `clsx` plus `tailwind-merge`, so a `className` you pass wins over a component's own `bg-*`, `text-*`, `rounded-*` or `p-*`. The registry adds `clsx`, `tailwind-merge` and `class-variance-authority` as dependencies.
- **Code and payloads render with Code Block** `tool-call-card`, `approval-prompt`, `trace-waterfall`, `content-core`, `docs-preview`, `docs-install`
  Tool Call Card arguments and results, Approval Prompt details, Trace Waterfall payloads, the code block in Content and the built-in code panels of Docs Preview and Docs Install now use Code Block: syntax colours, a keyboard-scrollable region and wrapping that follows the container.
- **Code Block can animate its fold** `code-block`
  Code Block takes `animateFold` to open and close "Show N more lines" with a height transition instead of swapping the lines. Off by default; it needs the Motion helpers, which install with it.
- **Code Block nests and streams** `code-block`
  Code Block takes `label` to replace the language name in its header, `flush` to drop its frame inside another card, `maxHeight` to scroll inside a cap, and `follow` to keep the newest line in view while code streams in until the reader scrolls up.
- **Counts on the Changelog Feed filter** `changelog-feed`
  The type chips show how many entries each has, and the block exports `changeTagClass` for views that share its tag colours.
- **Data Table toolbar on narrow screens** `data-table`
  Below 640px the toolbar sits on two rows: the row count and the Columns menu, then search with the density switch.
- **Fleet header: hideable title, no doubled signals** `agent-fleet`
  Pass `title={null}` when the page already has a heading: the header then shows only the totals. The totals leave out "0 sub-agents", and a row no longer repeats "1 needs you" next to its own "Needs you" badge (the text now counts only sub-agents waiting below).
- **Heading level and landmark props** `hero`, `error-pages`, `data-table`, `app-shell`, `sidebar`
  Hero and error pages take `as` (h1 by default, h2 or h3 when they are not the page title). DataTable takes `titleAs`. AppShell takes `embedded` and `labelPrefix`, and Sidebar takes `landmark`, so a shell shown inside another page adds no second main or aside and its labels stay unique. The settings avatar file input has a label.
- **No layout transitions in slider, cursor and agent views** `slider`, `custom-cursor`, `context-window`, `agent-monitor`, `trace-waterfall`, `ai-answer`
  The slider fill and thumb snap to the value, the cursor dot and label pill swap size at once while colour and press scale still ease, and the context window, agent monitor header, trace waterfall height and AI answer height snap instead of animating layout.
- **Quieter application blocks** `notification-center`, `auth-card`, `settings-profile`, `setup-wizard`, `search-results`, `activity-feed`, `template-app-dashboard`, `template-saas-landing`
  Each state now has one signal. Notification Center shows the state as a coloured word with no extra dot, Auth Card keeps Continue enabled and validates on submit, and Settings Profile shows the bio counter once. Setup Wizard puts each step's description in the panel only, so the stepper labels stay even. Search Results skips the type chip when the breadcrumb already says it, and the All filter carries no count. Activity Feed lines its times up whether or not a row has details. The App Dashboard template shows consistent counts and a recent-activity list that does not repeat the agents above it, and the SaaS Landing template fades its dither field out behind the text and stats.
- **Shimmer sweep and pill, Word Rotate morph** `shimmer-text`, `word-rotate`
  Shimmer Text takes `variant="sweep"`, one soft light band across the whole label, and `pill` for an announcement chip such as "Introducing Agent Avatar". Word Rotate takes `transition="morph"`, a blur crossfade in the same slot, instead of the rising swap.
- **Site header right cluster spacing** `site-header`
  The right side of the header has one rhythm: 8px between the icon buttons, 12px around the account slot and before the call to action. A hidden child (a CTA a paid user doesn't see) leaves no hole.
- **Skeleton: one shared sweep, presets and a loaded crossfade** `skeleton`
  Every skeleton on a page now shares one light sweep, like a single light passing over the layout, instead of each block pulsing on its own. New presets (`SkeletonText`, `SkeletonProfile`, `SkeletonList`, `SkeletonMediaGrid`) and `SkeletonGate`, which fades the skeleton out as the real content fades in without moving anything. `<Skeleton className>` works as before. Reduced motion shows still blocks and an instant swap.
- **Stats Band footnote sits closer to the band** `stats-band`
  The source footnote under the band is closer to the numbers it explains.
- **Stats Band proof visuals and divided tone** `stats-band`
  Stats Band takes a `visual` per stat (a trend line, daily bars or a distribution with a marker, all in one ink colour), a `context` line that fades in on hover or focus where a mouse is present and is always shown on touch screens, and a new `divided` tone, a hairline grid.
- **Tabs indicator and illustrations without width or height motion** `tabs`, `prompt-to-team`, `model-orbit`, `tab-overload`
  The tabs indicator now glides by transform and opacity with the shared ease-out and 180ms; its size snaps to the new tab instead of animating width and height. Illustration fades and pops are within 280ms; line draws and loops stay long because the motion is the content.
- **Agent Avatar cloud shape**
- **Canvas viewport**: pan, zoom and fit maths for node canvases.
- **Carousel, Quote and Team List as their own items**
- **Team Showcase**
- **Testimonials Stage**
- **Accent follows --su-accent**
- **Better example for Feature Split**
- **Calmer motion across blocks**
- **Chat App uses Conversation List**
- **Hero variants take a heading level**
- **Logo Marquee pause control and header**
- **Meter, win-rate and treemap motion without layout properties**
- **No more width and height transitions in blocks**
- **Permission Request shows the command in a Code Block**
- **Pricing Compare installs with Pricing Plans**
- **Agent blocks**: one signal per state, no clipped rows, each fact once.
- **Quieter header, board and map blocks**
- **State changes you can see**
- **Team Showcase links detect their platform**
- **Templates is its own section**
- **Usage Meter draws its daily bars with Chart**
- **Artifact Split no longer opens a modal on load**
- **Layout follows the block's own width**
- **Logo marquee no longer uses data-track**
- **Task Flow cards are never shown empty**

### Fixed

- **Cookie Consent: the policy link shows the kit focus ring** `cookie-consent`
  The "Cookie policy" link in `CookieConsent` now uses the kit focus ring (`focusRing`) instead of the browser's default 1px outline when reached with the keyboard.
- **Disabled buttons keep their look** `button`
  A disabled Button keeps its variant (primary stays dark, secondary stays a card chip) at half opacity with a not-allowed cursor, instead of reading as a filled grey slab. Hover and press effects no longer apply while it is disabled.
- **Headings inside a live example stay out of the page contents** `docs-preview`
  A preview's body is marked `data-toc="false"`, so a demo's own headings no longer show up in "On this page".
- **Logo Cloud no longer cuts names short** `logo-cloud`
  A name beside a mark wraps instead of ending in an ellipsis, so "Calendar" reads in full in a six-column row. The Zendesk icon follows the text colour, so it stays visible in dark mode.
- **One Props heading per docs page** `badge`, `input`, `checkbox`, `menu`, `theme-toggle`
  A docs page with two props tables no longer repeats the Props heading, so "On this page" lists it once and anchors stay unique.
- **Tab Overload keeps every tab label visible** `tab-overload`
  The window cascade steps down far enough that the next window no longer covers the tab label of the one behind it, for two to five windows.
- **Testimonial name and role wrap instead of truncating** `testimonials`
  The name and the role line under a quote wrap to a second line rather than ending in an ellipsis, so a long company name is never cut off.
- **Typewriter deleted only half of a phrase** `typewriter`
  Deleting a phrase or a long `back` count stopped halfway, so the next phrase typed onto the leftovers ("SummarizeCompare trackers"). It now deletes exactly what the script says.
- **User menu: the phone sheet slides in, out and back on a short swipe** `user-menu`
  On phones the `UserMenu` bottom sheet now slides up on open and down on close, and a swipe that stays under the threshold snaps back. Before, an inline `translate` overrode the class, so the sheet appeared and vanished with no motion and snapped back after a long swipe.

## 0.9.0 (2026-11-07) - Early access

The first public version: the base components, the core agent and chat views, backgrounds, text animation and the page blocks, the review, eval and cost views, more chat, dashboards and boards, maps, the voice orb and agent avatars, and the SDK adapters. Everything installs as source with the shadcn CLI.

### Breaking

- **Hero, with split, product and statement layouts** `hero`
  HeroCentered keeps align="start" for a left-aligned version.

  Migration: Import HeroSplit, HeroProduct and HeroStatement from blocks/marketing/hero-split, hero-product and hero-statement instead of hero, and install them as their own items (`hero-split` and so on).

### Added

- **Agent views** `agent-graph`, `agent-lanes`, `trace-waterfall`, `context-window`, `tool-call-card`, `approval-prompt`, `agent-plan`, `agent-monitor`, `agent-fleet`, `agent-handoff`, `agent-cursors`
  Views for showing what an agent does: its graph and lanes, a trace waterfall, the context window, tool calls, approvals, plans, and monitors for one agent or a fleet.
- **Backgrounds and text animation** `dot-spotlight`, `signal-lines`, `aurora`, `node-field`, `perspective-grid`, `grid-pattern`, `dither-field`, `flickering-grid`, `cube-field`, `token-stream`, `shimmer-text`, `decode-text`, `word-rotate`, `number-ticker`, `typewriter`
  Canvas and CSS backgrounds that keep clear of your content, and text effects for streaming tokens, shimmer, decode, rotating words, counters and typing. All of them hold still with reduced motion.
- **Base components** `button`, `dropdown`, `menu`, `segmented-control`, `theme-toggle`, `toggle-group`, `user-menu`, `input`, `select`, `combobox`, `checkbox`, `radio-group`, `switch`, `slider`, `file-drop`, `date-picker`, `date-range-picker`, `otp-input`, `password-field`, `password-strength`, `dialog`, `command-menu`, `popover`, `tooltip`, `toast`, `tabs`, `stepper`, `breadcrumb`, `pagination`, `avatar`, `data-table`, `badge`, `tag`, `card`, `kbd`, `separator`, `progress`, `accordion`, `skeleton`, `spinner`, `status-dot`, `shine-border`, `custom-cursor`, `parallax-card`
  Actions, forms, overlays, navigation, data display, feedback and a few effects: the building blocks the agent views are made of, each with a docs page, live examples and props.
- **Changelog and RSS feed**
  A changelog page with every release and an RSS feed.
- **Chat components** `ai-answer`, `message-actions`, `chat-composer`, `ghost-text`, `thinking-state`
  An answer with sources, message actions, a composer with attachments and commands, inline ghost-text suggestions, and a thinking state.
- **Docs, install guides and theming** `introduction`, `installation`, `ai-and-mcp`, `theming`
  Install any component with the shadcn CLI, theme everything from a few CSS variables, and point an AI assistant at the docs through MCP.
- **Illustrations** `run-pulse`, `tool-beam`, `prompt-to-team`, `model-reel`, `model-orbit`, `empty-states`
  Animated scenes for landing pages and empty states: a run pulse, tool beams, a prompt handed to a team, model reels and orbits.
- **Page blocks** `auth-card`, `settings-layout`, `site-header`, `site-footer`, `announcement-bar`, `sidebar`, `app-shell`, `error-pages`, `hero`, `logo-cloud`, `feature-grid`, `stats-band`, `cta-section`, `faq-section`, `newsletter`, `contact-section`, `blog-grid`, `blog-post`, `changelog-feed`, `search-results`, `catalog-grid`
  Sign-in and settings pages, an app shell and sidebar, site header and footer, marketing sections, blog and changelog layouts, search results and error pages.
- **Run store and the agent event model** `run`, `adapters`
  One store that every agent view reads from, fed by a small set of run events, so the views work with any agent framework.

### Changed
- **Agent components for review, evals and cost**
- **Dashboards, boards, pricing and maps**
- **Grounded answers, prompt templates and model choice**
- **SDK adapters**
- **Voice orb, agent avatars and vector search**
