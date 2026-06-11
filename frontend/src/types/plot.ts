export type PlotType =
  | 'line'
  | 'bar'
  | 'scatter'
  | 'histogram'
  | 'boxplot'
  | 'violin'
  | 'heatmap'
  | 'pie'
  | 'errorbar'
  | 'area'
  | 'step';

export type CanvasPreset = 'A4' | 'letter' | 'A5' | 'legal' | 'custom';

export interface PlotConfig {
  // Figure dimensions
  fig_width: number;
  fig_height: number;

  // Canvas (page)
  canvas_preset: CanvasPreset;
  canvas_width: number;
  canvas_height: number;
  margin_top: number;
  margin_bottom: number;
  margin_left: number;
  margin_right: number;

  // Figure position within printable area
  fig_x: number;
  fig_y: number;

  // Render
  dpi: number;

  // Typography
  font_family: string;
  font_size: number;
  title_size: number;
  label_size: number;
  tick_size: number;
  legend_size: number;

  // Lines & Ticks
  line_width: number;
  tick_length: number;
  tick_width: number;
  spine_width: number;
  grid: boolean;
  grid_alpha: number;

  // Markers
  marker_style: string;
  marker_size: number;
  marker_edge_width: number;
  marker_fill: boolean;

  // Style & Color
  style: string;
  color_palette: string;
  use_seaborn: boolean;
  custom_colors: string[] | null;

  // Legend
  legend_show: boolean;
  legend_location: string;
  legend_ncol: number;
  legend_frameon: boolean;
  legend_framealpha: number;
  legend_title: string;
  legend_fontsize: number;
  legend_markerscale: number;

  // Plot type
  sample_plot_type: PlotType;
}

export interface RenderResponse {
  image: string;
  width_px: number;
  height_px: number;
  render_ms: number;
}

export interface PaletteColors {
  [paletteName: string]: string[];
}

export const PALETTE_COLORS: PaletteColors = {
  tab10:      ['#1f77b4','#ff7f0e','#2ca02c','#d62728','#9467bd','#8c564b','#e377c2','#7f7f7f','#bcbd22','#17becf'],
  tab20:      ['#1f77b4','#aec7e8','#ff7f0e','#ffbb78','#2ca02c','#98df8a','#d62728','#ff9896','#9467bd','#c5b0d5'],
  Set1:       ['#e41a1c','#377eb8','#4daf4a','#984ea3','#ff7f00','#ffff33','#a65628','#f781bf','#999999'],
  Set2:       ['#66c2a5','#fc8d62','#8da0cb','#e78ac3','#a6d854','#ffd92f','#e5c494','#b3b3b3'],
  Set3:       ['#8dd3c7','#ffffb3','#bebada','#fb8072','#80b1d3','#fdb462','#b3de69','#fccde5'],
  Paired:     ['#a6cee3','#1f78b4','#b2df8a','#33a02c','#fb9a99','#e31a1c','#fdbf6f','#ff7f00'],
  viridis:    ['#440154','#3b528b','#21918c','#5ec962','#fde725'],
  plasma:     ['#0d0887','#7e03a8','#cc4778','#f89441','#f0f921'],
  coolwarm:   ['#3b4cc0','#6788ee','#b0c4de','#f7b89c','#b40426'],
  husl:       ['#f77189','#bb9832','#50b131','#36ada4','#3ba3ec','#bb80e9'],
  colorblind: ['#0173b2','#de8f05','#029e73','#d55e00','#cc78bc','#ca9161'],
};

export const CANVAS_PRESETS: Record<CanvasPreset, { w: number; h: number; label: string }> = {
  A4:     { w: 8.27,  h: 11.69, label: 'A4' },
  letter: { w: 8.5,   h: 11.0,  label: 'US Letter' },
  A5:     { w: 5.83,  h: 8.27,  label: 'A5' },
  legal:  { w: 8.5,   h: 14.0,  label: 'Legal' },
  custom: { w: 8.5,   h: 11.0,  label: 'Custom' },
};

export const DEFAULT_CONFIG: PlotConfig = {
  fig_width: 3.5,
  fig_height: 3.5,

  canvas_preset: 'letter',
  canvas_width: 8.5,
  canvas_height: 11.0,
  margin_top: 1.0,
  margin_bottom: 1.0,
  margin_left: 1.0,
  margin_right: 1.0,

  fig_x: 0.0,
  fig_y: 0.0,

  dpi: 150,

  font_family: 'serif',
  font_size: 10,
  title_size: 12,
  label_size: 10,
  tick_size: 8,
  legend_size: 9,

  line_width: 1.5,
  tick_length: 4.0,
  tick_width: 0.8,
  spine_width: 0.8,
  grid: false,
  grid_alpha: 0.3,

  marker_style: 'none',
  marker_size: 6,
  marker_edge_width: 1.0,
  marker_fill: true,

  style: 'default',
  color_palette: 'tab10',
  use_seaborn: false,
  custom_colors: null,

  legend_show: true,
  legend_location: 'best',
  legend_ncol: 1,
  legend_frameon: true,
  legend_framealpha: 0.8,
  legend_title: '',
  legend_fontsize: 9,
  legend_markerscale: 1.0,

  sample_plot_type: 'line',
};
