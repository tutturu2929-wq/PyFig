"""
PyFig Backend - FastAPI server for server-side matplotlib/seaborn rendering.
Returns base64-encoded PNG images for the frontend canvas preview.
"""

import io
import base64
import time
from typing import Optional

import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.colors as mcolors
import seaborn as sns

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="PyFig API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class PlotConfig(BaseModel):
    width_inches: float = Field(default=3.5, ge=1.0, le=20.0)
    height_inches: float = Field(default=3.5, ge=1.0, le=20.0)
    dpi: int = Field(default=150, ge=72, le=600)
    font_family: str = "serif"
    font_size: float = Field(default=10.0, ge=4.0, le=24.0)
    title_size: float = Field(default=12.0, ge=4.0, le=28.0)
    label_size: float = Field(default=10.0, ge=4.0, le=24.0)
    tick_size: float = Field(default=8.0, ge=4.0, le=20.0)
    legend_size: float = Field(default=9.0, ge=4.0, le=20.0)
    line_width: float = Field(default=1.5, ge=0.25, le=6.0)
    tick_length: float = Field(default=4.0, ge=1.0, le=15.0)
    tick_width: float = Field(default=0.8, ge=0.25, le=3.0)
    style: str = "default"
    color_palette: str = "tab10"
    use_seaborn: bool = False
    spine_width: float = Field(default=0.8, ge=0.25, le=3.0)
    grid: bool = False
    grid_alpha: float = Field(default=0.3, ge=0.0, le=1.0)
    sample_plot_type: str = "line"


class RenderResponse(BaseModel):
    image: str
    width_px: int
    height_px: int
    render_ms: float


SEABORN_STYLES = ["white", "whitegrid", "dark", "darkgrid", "ticks"]

COLOR_PALETTES = {
    "tab10": ["#1f77b4", "#ff7f0e", "#2ca02c", "#d62728", "#9467bd",
              "#8c564b", "#e377c2", "#7f7f7f", "#bcbd22", "#17becf"],
    "tab20": ["#1f77b4", "#aec7e8", "#ff7f0e", "#ffbb78", "#2ca02c",
              "#98df8a", "#d62728", "#ff9896", "#9467bd", "#c5b0d5"],
    "Set1":  ["#e41a1c", "#377eb8", "#4daf4a", "#984ea3", "#ff7f00",
              "#ffff33", "#a65628", "#f781bf", "#999999"],
    "Set2":  ["#66c2a5", "#fc8d62", "#8da0cb", "#e78ac3", "#a6d854",
              "#ffd92f", "#e5c494", "#b3b3b3"],
    "Set3":  ["#8dd3c7", "#ffffb3", "#bebada", "#fb8072", "#80b1d3",
              "#fdb462", "#b3de69", "#fccde5", "#d9d9d9", "#bc80bd"],
    "Paired": ["#a6cee3", "#1f78b4", "#b2df8a", "#33a02c", "#fb9a99",
               "#e31a1c", "#fdbf6f", "#ff7f00", "#cab2d6", "#6a3d9a"],
    "viridis": ["#440154", "#3b528b", "#21918c", "#5ec962", "#fde725"],
    "plasma":  ["#0d0887", "#7e03a8", "#cc4778", "#f89441", "#f0f921"],
    "coolwarm": ["#3b4cc0", "#6788ee", "#b0c4de", "#f7b89c", "#b40426"],
    "husl":    ["#f77189", "#bb9832", "#50b131", "#36ada4", "#3ba3ec", "#bb80e9"],
    "colorblind": ["#0173b2", "#de8f05", "#029e73", "#d55e00", "#cc78bc",
                   "#ca9161", "#fbafe4", "#949494", "#ece133", "#56b4e9"],
}


def _get_palette_colors(palette_name: str, n: int) -> list:
    """Return n colors from the named palette."""
    if palette_name in COLOR_PALETTES:
        colors = COLOR_PALETTES[palette_name]
        return [colors[i % len(colors)] for i in range(n)]
    try:
        return [mcolors.to_hex(c) for c in sns.color_palette(palette_name, n)]
    except Exception:
        return [mcolors.to_hex(c) for c in plt.cm.tab10(np.linspace(0, 1, n))]


def _apply_rcparams(config: PlotConfig) -> None:
    """Apply all rcParams from the config object."""
    plt.rcParams.update({
        "font.family": config.font_family,
        "font.size": config.font_size,
        "axes.titlesize": config.title_size,
        "axes.labelsize": config.label_size,
        "xtick.labelsize": config.tick_size,
        "ytick.labelsize": config.tick_size,
        "legend.fontsize": config.legend_size,
        "lines.linewidth": config.line_width,
        "xtick.major.size": config.tick_length,
        "ytick.major.size": config.tick_length,
        "xtick.major.width": config.tick_width,
        "ytick.major.width": config.tick_width,
        "axes.linewidth": config.spine_width,
        "axes.grid": config.grid,
        "grid.alpha": config.grid_alpha,
        "figure.dpi": config.dpi,
    })


def _render_line(ax, colors: list, config: PlotConfig) -> None:
    x = np.linspace(0, 2 * np.pi, 200)
    series = [
        ("sin(x)", np.sin(x)),
        ("cos(x)", np.cos(x)),
        ("sin(2x)", np.sin(2 * x)),
    ]
    for i, (label, y) in enumerate(series):
        ax.plot(x, y, label=label, color=colors[i % len(colors)],
                linewidth=config.line_width)
    ax.set_xlabel("x (radians)")
    ax.set_ylabel("Amplitude")
    ax.set_title("Trigonometric Functions")
    ax.legend()


def _render_bar(ax, colors: list, config: PlotConfig) -> None:
    categories = ["Control", "Exp A", "Exp B", "Exp C", "Exp D"]
    values = [2.3, 3.8, 2.9, 4.5, 3.1]
    errors = [0.2, 0.3, 0.25, 0.35, 0.28]
    x = np.arange(len(categories))
    bars = ax.bar(x, values, yerr=errors, capsize=4,
                  color=[colors[i % len(colors)] for i in range(len(categories))],
                  edgecolor="none", width=0.65)
    ax.set_xticks(x)
    ax.set_xticklabels(categories)
    ax.set_xlabel("Condition")
    ax.set_ylabel("Response (a.u.)")
    ax.set_title("Group Comparison")
    ax.set_ylim(0, max(values) * 1.3)


def _render_scatter(ax, colors: list, config: PlotConfig) -> None:
    rng = np.random.default_rng(42)
    groups = [
        ("Group A", rng.normal(2, 0.6, 40), rng.normal(3, 0.7, 40)),
        ("Group B", rng.normal(4, 0.5, 40), rng.normal(5, 0.6, 40)),
        ("Group C", rng.normal(6, 0.7, 40), rng.normal(2.5, 0.5, 40)),
    ]
    for i, (label, x, y) in enumerate(groups):
        ax.scatter(x, y, label=label, color=colors[i % len(colors)],
                   alpha=0.75, s=20, edgecolors="none")
    ax.set_xlabel("Feature 1")
    ax.set_ylabel("Feature 2")
    ax.set_title("Sample Scatter Plot")
    ax.legend()


@app.post("/api/render", response_model=RenderResponse)
async def render_figure(config: PlotConfig):
    t_start = time.perf_counter()

    # Reset matplotlib state
    plt.rcdefaults()

    # Apply seaborn style if requested
    if config.use_seaborn:
        style = config.style if config.style in SEABORN_STYLES else "white"
        try:
            sns.set_style(style)
        except Exception:
            pass

    _apply_rcparams(config)

    colors = _get_palette_colors(config.color_palette, 10)

    fig, ax = plt.subplots(figsize=(config.width_inches, config.height_inches),
                            dpi=config.dpi)

    plot_type = config.sample_plot_type.lower()
    if plot_type == "bar":
        _render_bar(ax, colors, config)
    elif plot_type == "scatter":
        _render_scatter(ax, colors, config)
    else:
        _render_line(ax, colors, config)

    if config.grid:
        ax.grid(True, alpha=config.grid_alpha)

    for spine in ax.spines.values():
        spine.set_linewidth(config.spine_width)

    try:
        fig.tight_layout()
    except Exception:
        pass

    buf = io.BytesIO()
    fig.savefig(buf, format="png", dpi=config.dpi, bbox_inches="tight")
    plt.close(fig)

    buf.seek(0)
    img_b64 = base64.b64encode(buf.read()).decode("utf-8")

    width_px = int(config.width_inches * config.dpi)
    height_px = int(config.height_inches * config.dpi)

    render_ms = (time.perf_counter() - t_start) * 1000

    return RenderResponse(
        image=img_b64,
        width_px=width_px,
        height_px=height_px,
        render_ms=round(render_ms, 1),
    )


@app.get("/api/styles")
async def get_styles():
    return {
        "seaborn_styles": SEABORN_STYLES,
        "matplotlib_styles": ["default", "classic", "ggplot", "bmh", "seaborn-v0_8"],
    }


@app.get("/api/palettes")
async def get_palettes():
    return {
        "palettes": {name: colors[:6] for name, colors in COLOR_PALETTES.items()}
    }


@app.get("/health")
async def health():
    return {"status": "ok"}
