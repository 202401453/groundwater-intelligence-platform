export const CHART_COLORS = {
  ocean: '#1A5C92',
  sky: '#2B84C2',
  aqua: '#17898D',
  turquoise: '#26A69A',
  mint: '#1F8363',
  sage: '#387D5C',
  lavender: '#6654A8',
  periwinkle: '#4F77BE',
  peach: '#C4683B',
  amber: '#C48229',
  creamGold: '#B3884D',
  rust: '#B84B3C',
  slate: '#5F737E',

  grid: '#E7EFF4',
  axisText: '#4D6372',
};

/** Multi-color harmonious environmental palette combining Ocean, Turquoise, Lavender, Mint & Peach */
export const HYDRO_MULTI_PALETTE = [
  '#1A5C92', // Ocean Blue
  '#179692', // Turquoise Aqua
  '#6654A8', // Soft Lavender
  '#238A66', // Mint Sage
  '#C97344', // Warm Terracotta-Peach
];

export const LAVENDER_MULTI_PALETTE = HYDRO_MULTI_PALETTE;
export const SERIES_PALETTE = HYDRO_MULTI_PALETTE;

export const CHART_AXIS_PROPS = {
  tick: { fill: CHART_COLORS.axisText, fontSize: 11 },
  axisLine: { stroke: '#D2E0E8' },
  tickLine: { stroke: '#D2E0E8' },
};

export const CHART_TOOLTIP_STYLE = {
  backgroundColor: 'rgba(255, 255, 255, 0.97)',
  border: '1px solid #C6DCE8',
  borderRadius: '12px',
  boxShadow: '0 8px 20px rgba(21, 40, 54, 0.1)',
  fontSize: '12px',
  color: '#152836',
  padding: '9px 12px',
};
