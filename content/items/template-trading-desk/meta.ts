import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-trading-desk",
  title: "Trading Desk",
  description:
    "A paper-trading screen on the App Shell, with prices that tick while it is on screen. The Trade page puts a watchlist kept in your own order beside a candle chart (volume underneath, 20 and 50 day averages, five ranges) and an order ticket. Point at the chart or focus it and walk the candles with the arrow keys; + and − zoom in on the latest ones. The ticket takes market and limit orders, checks your cash and the shares you hold, and keeps limit orders working until the price reaches them or you cancel. Holdings, Orders and History pages show the account, with a sheet per position. Pause the feed from the header; nothing here talks to a real broker unless you pass the callbacks.",
  section: "Templates",
  category: "Dashboards",
  usedFor: ["The trading area of a brokerage or investing app", "A live-updating market screen to start from", "Showing order entry with validation against cash and holdings"],
  examples: [
    { title: "Trading Desk", controls: [], registry: ["template-trading-desk"] },
    { title: "Holdings, feed paused", controls: [], registry: ["template-trading-desk"] },
  ],
  registry: ["template-trading-desk"],
  props: [
    {
      rows: [
        { name: "symbols", type: "DeskSymbol[]", default: "seven invented companies", description: "{ ticker, name, sector, price, previousClose, volatility }. Candles are drawn from a seeded walk that ends at price (buildCandles); swap it for your own data." },
        { name: "watchlist", type: "string[]", default: "every sample ticker", description: "Tickers in watchlist order." },
        { name: "positions / cash", type: "Position[] / number", default: "four holdings / $18,420.50", description: "Positions: { ticker, shares, cost } with cost the average paid per share." },
        { name: "orders / events", type: "DeskOrder[] / DeskEvent[]", default: "five orders / five events", description: "Orders: { id, side, type, ticker, shares, price, status, at }; working limit orders fill once the live price reaches them. Events: { id, text, amount?, at } for History." },
        { name: "account", type: "string", default: '"Personal account"', description: "Name in the switcher and the breadcrumb." },
        { name: "defaultTicker / defaultRange / defaultPage", type: 'string / "1D" | "1W" | "1M" | "6M" | "1Y" / DeskPage', default: 'first watchlist ticker / "6M" / "trade"', description: "Where it opens." },
        { name: "live / tickInterval", type: "boolean / number", default: "true / 1200", description: "The simulated feed and its pace in ms. It only runs while the screen is visible." },
        { name: "onPlaceOrder / onCancelOrder", type: "(order) => void | Promise<void> / (order) => void | Promise<void>", description: "Awaited before an order is placed or canceled; a rejection leaves it as it was and says so." },
        { name: "layout", type: '"fill" | "page"', default: '"fill"', description: "fill: fills its parent, which needs a height. page: one viewport tall under a sticky topbar." },
        { name: "embedded / labelPrefix", type: "boolean / string", default: "false / -", description: "For a screen shown inside another page: no second main landmark, and unique navigation labels." },
        { name: "PriceChart", type: "component", description: "The candle chart on its own: { candles, ticker, rangeLabel, averages, onRead }." },
      ],
    },
  ],
  handles: [
    "Ticks every price on a seeded walk only while the screen is on screen, the tab is visible and the feed is on; the last candle, watchlist, header price and account value follow.",
    "Draws candles, volume and two moving averages in SVG sized to its box, with the live price as a dashed line labelled on the axis.",
    "Validates the ticket before placing: whole shares, a limit price when needed, enough cash for a buy and enough shares for a sale.",
    "Fills market orders and limit orders that can trade at once, books the cash, the position and its average cost, and lists the rest as working until the price crosses them.",
    "Sorts holdings by symbol, value or gain, and opens each position in a sheet with a shortcut back to the ticket.",
    "Writes every direction with an arrow and a plus or minus, not only a colour.",
  ],
  states: [
    { state: "Price tick", moves: "Header price and totals count to the new value; the last candle grows", timing: "300ms" },
    { state: "Place an order", moves: "The button shows a spinner, then a toast", timing: "~450ms" },
    { state: "Feed paused or off screen", moves: "Nothing ticks", timing: "none" },
    { state: "Reduced motion", moves: "Numbers change at once; prices still update", timing: "0ms" },
  ],
  worksWith: [
    { slug: "app-shell", title: "App shell", note: "Installed with it. Pages and the account value are its sidebar." },
    { slug: "segmented-control", title: "Segmented control", note: "Installed with it. Range, side, order type and the order filter." },
    { slug: "sheet", title: "Sheet", note: "Installed with it. The position sheet." },
    { slug: "toast", title: "Toast", note: "Installed with it. Fills and placed orders." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "Watchlist: one tab stop; the arrow keys, Home and End move between symbols, Enter charts one, Alt with an arrow moves it in the list.",
        "Chart: focus it, then Left and Right step a candle (Shift steps ten), Home and End jump to the ends, + and − zoom around the newest candles, 0 shows all of them, and Escape drops the crosshair. In the share field Up and Down step by one.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The chart is an image with a price chart role description, a name with the symbol, range, candle count and last price, and its keys spelled out in a description. Every keyboard step reads that candle aloud through a polite live region.",
        "Each watchlist row names the ticker, company, price and change, and the charted one carries aria-current. Holdings is a table whose sortable headers are buttons with aria-sort. Order problems are written under the button in an alert.",
        "Canceling a working order moves focus to the next working order's Cancel, or back to the order button (or the order filter on the Orders page). Simulated ticks are never announced; placed orders, cancels and pausing are.",
      ],
    },
  ],
  whenToUse: ["An investing or brokerage product that needs a trading screen with quotes, a chart, order entry and the account."],
  whenNotToUse: ["A portfolio overview without trading: use [Finance Overview](/docs/template-finance-overview).", "One metric that ticks: use [Metric Ticker](/docs/metric-ticker)."],
};

export default meta;
