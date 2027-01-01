import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "request-logs",
  title: "Request logs",
  description: "The page an API dashboard opens when someone asks what happened to a request. Traffic bars with release marks, a drag to zoom a time range, filter chips with and or logic and a query line, a table that draws only the rows in view, and a sheet with the request and response headers and body, plus a Replay that can be cancelled.",
  section: "Blocks",
  category: "Operations",
  usedFor: [],
  examples: [
    {
      title: "Request logs",
      controls: [],
      registry: [
        "request-logs"
      ],
    },
    {
      title: "Controlled",
      controls: [],
      registry: [
        "request-logs"
      ],
    },
    {
      title: "No traffic yet",
      controls: [],
      registry: [
        "request-logs"
      ],
    }
  ],
  registry: [
    "request-logs"
  ],
  props: [
    {
      rows: [
        {
          name: "logsrequired",
          type: "RequestLog[]",
          default: "required",
          description: "{ id, at (epoch ms), method, path, status, latencyMs, bytes?, release?, requestHeaders?, responseHeaders?, requestBody?, responseBody? }. A body is a parsed value (shown in the JSON inspector) or a string (shown as code). Any order; the table lists newest first."
        },
        {
          name: "releases",
          type: "ReleaseMarker[]",
          default: "[]",
          description: "{ id, at, label }. Drawn as dashed marks on the bars, with a flag that names the release on hover and focus."
        },
        {
          name: "range / defaultRange / onRangeChange",
          type: "TimeRange | null / TimeRange | null / (range) => void",
          default: "null",
          description: "The zoomed time range, { from, to } in epoch ms, or null for everything. A drag on the bars (or Enter on a keyboard selection) sets it; Zoom out widens it by a step and Reset clears it."
        },
        {
          name: "filter / defaultFilter / onFilterChange",
          type: "LogFilter / LogFilter / (filter) => void",
          default: "{}",
          description: "Field id to values: method (GET), status (5xx or 404), path (/v1/orders, or /v1/ord*), latency (<100, 100-500, >500). Values inside a field are OR."
        },
        {
          name: "mode / defaultMode / onModeChange",
          type: "\"all\" | \"any\" / \"all\" / (mode) => void",
          default: "\"all\"",
          description: "How fields combine: all is AND, any is OR. The switch appears once two fields are active."
        },
        {
          name: "selected / defaultSelected / onSelect",
          type: "string | null / string | null / (id) => void",
          default: "null",
          description: "The log whose sheet is open."
        },
        {
          name: "onReplay",
          type: "(log, signal) => Promise<{ statusCode?, latencyMs? } | void>",
          description: "Adds Replay to the sheet. The signal aborts on Cancel, when another replay starts and on unmount; a late answer is dropped. Throw to show the message and Replay again. Without it the button is not shown."
        },
        {
          name: "origin",
          type: "string",
          default: "\"\"",
          description: "Written before the path in Copy as cURL."
        },
        {
          name: "buckets",
          type: "number",
          default: "48",
          description: "Bars across the strip. Each bar is a bucket of the visible range."
        },
        {
          name: "tableHeight",
          type: "number",
          default: "360",
          description: "Height of the log table in px. Only the rows in view are drawn."
        },
        {
          name: "title / description",
          type: "ReactNode",
          default: "Request logs",
          description: "The heading and the line under it. The region is named by the title: give each block on a page its own."
        },
        {
          name: "headingLevel",
          type: "2 | 3 | 4",
          default: "2",
          description: "The level of the title."
        },
        {
          name: "Query line",
          type: "text",
          description: "method:GET,POST status:5xx latency:>500 path:/v1/orders/*. One-letter names (m, s, p, l) work, and a bare or makes the fields combine with any. Enter applies it; a term it does not understand is named and nothing changes."
        },
        {
          name: "Keyboard",
          type: "bars and table",
          description: "On the bars: Left and Right move, Shift extends, Enter zooms to the selection, Escape clears it. The table is one tab stop: Up and Down, Home, End, Page Up and Page Down move, Enter or Space opens the sheet."
        },
        {
          name: "Motion",
          type: "bars and sheet",
          description: "Bars glide to their new heights when the range or filter changes, the sheet slides in as a Sheet does, and Copy swaps text. Nothing plays on first render and reduced motion makes it instant."
        },
        {
          name: "a11y",
          type: "region",
          description: "The bars are a group with a text readout for the bar under the pointer or keys. Status is a number in a badge, never colour alone. The count line and the replay result are polite live regions."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "An API dashboard where someone asks what happened to a request: filter the traffic, zoom to the minutes around a deploy, open one request and send it again.",
    "Support and on-call work that starts from a time range and a status class and ends at the exact headers and body."
  ],
  whenNotToUse: [
    "Endpoints that receive your events and their deliveries: use [Webhooks](/docs/webhooks).",
    "A live view of runs, latency and spend that updates as it happens: use [Live Metrics](/docs/live-metrics).",
    "One chart with no table or sheet around it: use [Chart](/docs/chart)."
  ]
};

export default meta;
