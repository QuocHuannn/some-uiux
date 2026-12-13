import { Box, Line, Sketch, Text, fitViewBox } from "@/components/ui/some-uiux/blocks/catalog/sketch";

const ACCENT = "rgb(79 70 229)";
const cls = "h-full w-auto max-w-full text-foreground";

const faint = (x: number, y: number, w: number, h: number) => <rect x={x} y={y} width={w} height={h} rx={h / 2} fill="currentColor" fillOpacity={0.07} />;

const soft = (x: number, y: number, w: number, h: number, r: number, op = 0.42, fill = 0.07) => (
  <rect x={x + 0.5} y={y + 0.5} width={w - 1} height={h - 1} rx={r} fill="currentColor" fillOpacity={fill} stroke="currentColor" strokeOpacity={op} strokeWidth={1} vectorEffect="non-scaling-stroke" />
);

export const NotFoundArt = (
  <Sketch className={cls} viewBox="-2.35 -8 164.7 102.9">
    {soft(52, 23, 56, 12, 4.5, 0.5, 0.1)}
    <circle cx={57.8} cy={28.6} r={2.3} fill="none" stroke={ACCENT} strokeWidth={0.7} />
    <path d="M59.5 30.4l1.9 1.9" stroke={ACCENT} strokeWidth={0.7} strokeLinecap="round" />
    <Text x={63.5} y={29} w={20.7} h={1.6} strong />
    {faint(52, 40.2, 56, 5)}
    {faint(52, 47.5, 46, 5)}
    {faint(52, 54.8, 37, 5)}
  </Sketch>
);

export const ServerErrorArt = (
  <Sketch className={cls} viewBox={fitViewBox({ x0: 24, y0: 47, x1: 109, y1: 82.2 }, 0.43)}>
    <Line d="M24 71.9h16a3 3 0 0 0 3-3v-2" />
    {soft(39, 56.3, 16, 12.2, 4, 0.6, 0.12)}
    <Line d="M55 59.4h5" />
    <Line d="M55 64.3h5" />
    <Box x={71.5} y={54.5} w={18.5} h={15} r={4} />
    <Text x={76.5} y={60} w={4} h={1.6} strong />
    <rect x={76.5} y={63.2} width={4} height={1.8} rx={0.9} fill={ACCENT} />
    <Line d="M90 62h5a5 5 0 0 0 5-5V47h9" />
    <rect x={52} y={82.3} width={28.5} height={2.6} rx={1.3} fill="currentColor" fillOpacity={0.27} />
  </Sketch>
);

export const MaintenanceArt = (
  <Sketch className={cls} viewBox={fitViewBox({ x0: 47, y0: 28, x1: 105, y1: 78 }, 0.38)}>
    {soft(47, 28, 58, 50, 5, 0.32, 0.06)}
    <line x1={47.5} x2={104.5} y1={40.4} y2={40.4} stroke="currentColor" strokeOpacity={0.12} strokeWidth={1} vectorEffect="non-scaling-stroke" />
    <rect x={54.1} y={34} width={21.2} height={2.2} rx={1.1} fill="currentColor" fillOpacity={0.45} />
    {[0, 1, 2].map((i) => (
      <g key={i}>
        <rect x={53.3} y={45.6 + i * 8.7} width={5} height={5} rx={1.2} fill="none" stroke="currentColor" strokeOpacity={0.2} strokeWidth={1} vectorEffect="non-scaling-stroke" />
        <Text x={62.3} y={48.1 + i * 8.7} w={i === 1 ? 25 : 32.5} h={1.8} />
      </g>
    ))}
    <circle cx={100.2} cy={71.9} r={7.5} fill="var(--background)" />
    <circle cx={100.2} cy={71.9} r={7.1} fill="none" stroke={ACCENT} strokeWidth={1} vectorEffect="non-scaling-stroke" />
    <path d="M97 71.9l2.4 2.4 4-4.8" fill="none" stroke={ACCENT} strokeWidth={1.1} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
  </Sketch>
);
