"""
PyFig Backend - FastAPI server for server-side matplotlib/seaborn rendering.
Returns base64-encoded PNG images for the frontend canvas preview.
"""

import ast
import io
import base64
import time
from typing import Optional, List

import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.colors as mcolors
import seaborn as sns

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="PyFig API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class PlotConfig(BaseModel):
    # --- Figure dimensions (replaces width_inches/height_inches) ---
    fig_width: float = Field(default=3.5, ge=1.0, le=20.0)
    fig_height: float = Field(default=3.5, ge=1.0, le=20.0)

    # --- Canvas (page) ---
    canvas_preset: str = "letter"
    canvas_width: float = Field(default=8.5, ge=3.0, le=30.0)
    canvas_height: float = Field(default=11.0, ge=3.0, le=30.0)
    margin_top: float = Field(default=1.0, ge=0.0, le=4.0)
    margin_bottom: float = Field(default=1.0, ge=0.0, le=4.0)
    margin_left: float = Field(default=1.0, ge=0.0, le=4.0)
    margin_right: float = Field(default=1.0, ge=0.0, le=4.0)

    # --- Figure position within printable area ---
    fig_x: float = Field(default=0.0, ge=0.0)
    fig_y: float = Field(default=0.0, ge=0.0)

    # --- Render settings ---
    dpi: int = Field(default=150, ge=72, le=600)

    # --- Typography ---
    font_family: str = "serif"
    font_size: float = Field(default=10.0, ge=4.0, le=24.0)
    title_size: float = Field(default=12.0, ge=4.0, le=28.0)
    label_size: float = Field(default=10.0, ge=4.0, le=24.0)
    tick_size: float = Field(default=8.0, ge=4.0, le=20.0)
    legend_size: float = Field(default=9.0, ge=4.0, le=20.0)

    # --- Lines & Ticks ---
    line_width: float = Field(default=1.5, ge=0.25, le=6.0)
    tick_length: float = Field(default=4.0, ge=1.0, le=15.0)
    tick_width: float = Field(default=0.8, ge=0.25, le=3.0)
    spine_width: float = Field(default=0.8, ge=0.25, le=3.0)
    grid: bool = False
    grid_alpha: float = Field(default=0.3, ge=0.0, le=1.0)

    # --- Markers ---
    marker_style: str = "none"
    marker_size: float = Field(default=6.0, ge=2.0, le=20.0)
    marker_edge_width: float = Field(default=1.0, ge=0.0, le=3.0)
    marker_fill: bool = True

    # --- Style & Color ---
    style: str = "default"
    color_palette: str = "tab10"
    use_seaborn: bool = False
    custom_colors: Optional[List[str]] = None

    # --- Legend ---
    legend_show: bool = True
    legend_location: str = "best"
    legend_ncol: int = Field(default=1, ge=1, le=6)
    legend_frameon: bool = True
    legend_framealpha: float = Field(default=0.8, ge=0.0, le=1.0)
    legend_title: str = ""
    legend_fontsize: float = Field(default=9.0, ge=6.0, le=18.0)
    legend_markerscale: float = Field(default=1.0, ge=0.5, le=3.0)

    # --- Plot type ---
    sample_plot_type: str = "line"


class RenderResponse(BaseModel):
    image: str
    width_px: int
    height_px: int
    render_ms: float


class ParseCodeRequest(BaseModel):
    code: str


class ParseCodeResponse(BaseModel):
    detected_params: List[str]
    fig_width: Optional[float] = None
    fig_height: Optional[float] = None
    font_size: Optional[float] = None
    title_size: Optional[float] = None
    label_size: Optional[float] = None
    tick_size: Optional[float] = None
    legend_size: Optional[float] = None
    line_width: Optional[float] = None
    dpi: Optional[int] = None
    grid: Optional[bool] = None
    spine_width: Optional[float] = None
    tick_length: Optional[float] = None
    tick_width: Optional[float] = None
    font_family: Optional[str] = None
    color_palette: Optional[str] = None
    use_seaborn: Optional[bool] = None
    style: Optional[str] = None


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


def _get_palette_colors(config: PlotConfig, n: int) -> list:
    """Return n colors: custom_colors override first, then named palette."""
    if config.custom_colors and len(config.custom_colors) > 0:
        colors = config.custom_colors
        return [colors[i % len(colors)] for i in range(n)]
    palette_name = config.color_palette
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


def _get_marker_kwargs(config: PlotConfig) -> dict:
    """Return marker-related kwargs for line/scatter plots."""
    if config.marker_style == "none":
        return {"marker": "None"}
    mfc = None if config.marker_fill else "none"
    kwargs: dict = {
        "marker": config.marker_style,
        "markersize": config.marker_size,
        "markeredgewidth": config.marker_edge_width,
    }
    if mfc is not None:
        kwargs["markerfacecolor"] = mfc
    return kwargs


def _apply_legend(ax, config: PlotConfig) -> None:
    """Apply legend settings to axes."""
    if not config.legend_show:
        try:
            ax.get_legend().remove()
        except Exception:
            pass
        return

    loc = config.legend_location
    kwargs: dict = {
        "ncol": config.legend_ncol,
        "frameon": config.legend_frameon,
        "framealpha": config.legend_framealpha,
        "fontsize": config.legend_fontsize,
        "markerscale": config.legend_markerscale,
    }
    if config.legend_title:
        kwargs["title"] = config.legend_title

    if loc == "outside right":
        kwargs["loc"] = "upper left"
        kwargs["bbox_to_anchor"] = (1.02, 1)
        kwargs["borderaxespad"] = 0.0
    elif loc == "outside bottom":
        kwargs["loc"] = "upper center"
        kwargs["bbox_to_anchor"] = (0.5, -0.15)
    else:
        kwargs["loc"] = loc

    try:
        ax.legend(**kwargs)
    except Exception:
        ax.legend()


# ── Plot renderers ────────────────────────────────────────────────────────────

def _render_line(ax, colors: list, config: PlotConfig) -> None:
    x = np.linspace(0, 2 * np.pi, 200)
    series = [
        ("sin(x)", np.sin(x)),
        ("cos(x)", np.cos(x)),
        ("sin(2x)", np.sin(2 * x)),
    ]
    mk = _get_marker_kwargs(config)
    for i, (label, y) in enumerate(series):
        ax.plot(x, y, label=label, color=colors[i % len(colors)],
                linewidth=config.line_width, **mk)
    ax.set_xlabel("x (radians)")
    ax.set_ylabel("Amplitude")
    ax.set_title("Trigonometric Functions")
    _apply_legend(ax, config)


def _render_bar(ax, colors: list, config: PlotConfig) -> None:
    categories = ["Control", "Exp A", "Exp B", "Exp C", "Exp D"]
    values = [2.3, 3.8, 2.9, 4.5, 3.1]
    errors = [0.2, 0.3, 0.25, 0.35, 0.28]
    x = np.arange(len(categories))
    ax.bar(x, values, yerr=errors, capsize=4,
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
    mk = config.marker_style if config.marker_style != "none" else "o"
    for i, (label, x, y) in enumerate(groups):
        facecolor = colors[i % len(colors)] if config.marker_fill else "none"
        ax.scatter(x, y, label=label, color=colors[i % len(colors)],
                   alpha=0.75, s=config.marker_size ** 2,
                   marker=mk,
                   facecolors=facecolor,
                   edgecolors=colors[i % len(colors)],
                   linewidths=config.marker_edge_width)
    ax.set_xlabel("Feature 1")
    ax.set_ylabel("Feature 2")
    ax.set_title("Sample Scatter Plot")
    _apply_legend(ax, config)


def _render_histogram(ax, colors: list, config: PlotConfig) -> None:
    rng = np.random.default_rng(7)
    datasets = [
        ("Population A", rng.normal(0, 1, 300)),
        ("Population B", rng.normal(1.5, 1.2, 300)),
        ("Population C", rng.normal(-1, 0.8, 300)),
    ]
    for i, (label, data) in enumerate(datasets):
        ax.hist(data, bins=30, alpha=0.55, label=label,
                color=colors[i % len(colors)], edgecolor="none")
    ax.set_xlabel("Value")
    ax.set_ylabel("Count")
    ax.set_title("Distribution Comparison")
    _apply_legend(ax, config)


def _render_boxplot(ax, colors: list, config: PlotConfig) -> None:
    rng = np.random.default_rng(13)
    n_groups = 5
    data = [rng.normal(loc, 0.7, 50) for loc in np.linspace(1, 3, n_groups)]
    labels = [f"G{i+1}" for i in range(n_groups)]
    bp = ax.boxplot(data, labels=labels, patch_artist=True, notch=False,
                    medianprops=dict(color="white", linewidth=1.5))
    for patch, color in zip(bp["boxes"], [colors[i % len(colors)] for i in range(n_groups)]):
        patch.set_facecolor(color)
        patch.set_alpha(0.75)
    ax.set_xlabel("Group")
    ax.set_ylabel("Value")
    ax.set_title("Box Plot Comparison")


def _render_violin(ax, colors: list, config: PlotConfig) -> None:
    rng = np.random.default_rng(21)
    n_groups = 4
    data = [rng.normal(loc, scale, 80)
            for loc, scale in zip(np.linspace(1, 3, n_groups), [0.5, 0.9, 0.6, 1.1])]
    labels = [f"Group {chr(65+i)}" for i in range(n_groups)]
    parts = ax.violinplot(data, positions=range(1, n_groups + 1), showmedians=True)
    for i, pc in enumerate(parts["bodies"]):
        pc.set_facecolor(colors[i % len(colors)])
        pc.set_alpha(0.7)
    ax.set_xticks(range(1, n_groups + 1))
    ax.set_xticklabels(labels)
    ax.set_xlabel("Group")
    ax.set_ylabel("Value")
    ax.set_title("Violin Plot")


def _render_heatmap(ax, colors: list, config: PlotConfig) -> None:
    rng = np.random.default_rng(99)
    n = 8
    # Symmetric correlation-like matrix
    A = rng.normal(0, 1, (n, n))
    corr = np.corrcoef(A)
    im = ax.imshow(corr, cmap="coolwarm", vmin=-1, vmax=1, aspect="auto")
    labels = [f"V{i+1}" for i in range(n)]
    ax.set_xticks(range(n))
    ax.set_xticklabels(labels, fontsize=7)
    ax.set_yticks(range(n))
    ax.set_yticklabels(labels, fontsize=7)
    ax.set_title("Correlation Heatmap")
    plt.colorbar(im, ax=ax, fraction=0.046, pad=0.04)


def _render_pie(ax, colors: list, config: PlotConfig) -> None:
    slices = [28, 22, 18, 16, 16]
    labels = ["Alpha", "Beta", "Gamma", "Delta", "Epsilon"]
    pie_colors = [colors[i % len(colors)] for i in range(len(slices))]
    ax.pie(slices, labels=labels, colors=pie_colors, autopct="%1.0f%%",
           startangle=90, pctdistance=0.82,
           textprops={"fontsize": config.tick_size})
    ax.set_title("Category Distribution")


def _render_errorbar(ax, colors: list, config: PlotConfig) -> None:
    rng = np.random.default_rng(55)
    x = np.linspace(0, 10, 12)
    series = [
        ("Series A", np.sin(x * 0.7) + rng.normal(0, 0.1, len(x)),
         rng.uniform(0.1, 0.3, len(x))),
        ("Series B", np.cos(x * 0.5) + rng.normal(0, 0.1, len(x)),
         rng.uniform(0.1, 0.25, len(x))),
    ]
    mk = _get_marker_kwargs(config)
    if mk.get("marker") == "None":
        mk["marker"] = "o"
    for i, (label, y, err) in enumerate(series):
        ax.errorbar(x, y, yerr=err, label=label,
                    color=colors[i % len(colors)],
                    linewidth=config.line_width,
                    capsize=3, capthick=0.8, **mk)
    ax.set_xlabel("X")
    ax.set_ylabel("Y ± σ")
    ax.set_title("Error Bar Plot")
    _apply_legend(ax, config)


def _render_area(ax, colors: list, config: PlotConfig) -> None:
    x = np.linspace(0, 4 * np.pi, 200)
    series = [
        ("sin(x)", np.sin(x)),
        ("0.6·cos(x)", 0.6 * np.cos(x)),
        ("0.4·sin(2x)", 0.4 * np.sin(2 * x)),
    ]
    mk = _get_marker_kwargs(config)
    for i, (label, y) in enumerate(series):
        ax.fill_between(x, y, alpha=0.35, color=colors[i % len(colors)])
        ax.plot(x, y, label=label, color=colors[i % len(colors)],
                linewidth=config.line_width, **mk)
    ax.set_xlabel("x")
    ax.set_ylabel("Amplitude")
    ax.set_title("Area Plot")
    _apply_legend(ax, config)


def _render_step(ax, colors: list, config: PlotConfig) -> None:
    rng = np.random.default_rng(33)
    x = np.arange(0, 20)
    series = [
        ("Channel A", np.cumsum(rng.normal(0, 1, len(x)))),
        ("Channel B", np.cumsum(rng.normal(0, 1, len(x)))),
        ("Channel C", np.cumsum(rng.normal(0, 1, len(x)))),
    ]
    mk = _get_marker_kwargs(config)
    for i, (label, y) in enumerate(series):
        ax.step(x, y, label=label, where="mid",
                color=colors[i % len(colors)],
                linewidth=config.line_width, **mk)
    ax.set_xlabel("Step")
    ax.set_ylabel("Cumulative Value")
    ax.set_title("Step Function Plot")
    _apply_legend(ax, config)


PLOT_RENDERERS = {
    "line": _render_line,
    "bar": _render_bar,
    "scatter": _render_scatter,
    "histogram": _render_histogram,
    "boxplot": _render_boxplot,
    "violin": _render_violin,
    "heatmap": _render_heatmap,
    "pie": _render_pie,
    "errorbar": _render_errorbar,
    "area": _render_area,
    "step": _render_step,
}


@app.post("/api/render", response_model=RenderResponse)
async def render_figure(config: PlotConfig):
    t_start = time.perf_counter()

    plt.rcdefaults()

    if config.use_seaborn:
        style = config.style if config.style in SEABORN_STYLES else "white"
        try:
            sns.set_style(style)
        except Exception:
            pass

    _apply_rcparams(config)

    colors = _get_palette_colors(config, 10)

    fig, ax = plt.subplots(figsize=(config.fig_width, config.fig_height),
                            dpi=config.dpi)

    plot_type = config.sample_plot_type.lower()
    renderer = PLOT_RENDERERS.get(plot_type, _render_line)
    renderer(ax, colors, config)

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

    width_px = int(config.fig_width * config.dpi)
    height_px = int(config.fig_height * config.dpi)

    render_ms = (time.perf_counter() - t_start) * 1000

    return RenderResponse(
        image=img_b64,
        width_px=width_px,
        height_px=height_px,
        render_ms=round(render_ms, 1),
    )


# ── /api/parse-code ───────────────────────────────────────────────────────────

def _safe_num(node) -> Optional[float]:
    """Extract numeric value from an AST node."""
    if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)):
        return float(node.value)
    if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.USub):
        v = _safe_num(node.operand)
        return -v if v is not None else None
    return None


def _safe_str(node) -> Optional[str]:
    """Extract string value from AST node."""
    if isinstance(node, ast.Constant) and isinstance(node.value, str):
        return node.value
    return None


def _safe_bool(node) -> Optional[bool]:
    """Extract bool from AST node (True/False constant)."""
    if isinstance(node, ast.Constant) and isinstance(node.value, bool):
        return node.value
    if isinstance(node, ast.Name):
        if node.id == "True":
            return True
        if node.id == "False":
            return False
    return None


def _extract_figsize(node) -> Optional[tuple]:
    """Extract figsize tuple (w, h) from AST node."""
    if isinstance(node, (ast.Tuple, ast.List)) and len(node.elts) == 2:
        w = _safe_num(node.elts[0])
        h = _safe_num(node.elts[1])
        if w is not None and h is not None:
            return (w, h)
    return None


@app.post("/api/parse-code", response_model=ParseCodeResponse)
async def parse_code(req: ParseCodeRequest):
    """Parse Python code and extract matplotlib/seaborn configuration parameters."""
    result: dict = {}
    detected: list = []

    try:
        tree = ast.parse(req.code)
    except SyntaxError as e:
        raise HTTPException(status_code=400, detail=f"Syntax error in code: {e}")

    RCPARAM_MAP = {
        "font.size": "font_size",
        "font.family": "font_family",
        "axes.titlesize": "title_size",
        "axes.labelsize": "label_size",
        "xtick.labelsize": "tick_size",
        "ytick.labelsize": "tick_size",
        "legend.fontsize": "legend_size",
        "lines.linewidth": "line_width",
        "figure.dpi": "dpi",
        "axes.grid": "grid",
        "axes.linewidth": "spine_width",
        "xtick.major.size": "tick_length",
        "ytick.major.size": "tick_length",
        "xtick.major.width": "tick_width",
        "ytick.major.width": "tick_width",
    }

    def apply_rcparam(key: str, val_node):
        mapped = RCPARAM_MAP.get(key)
        if mapped is None:
            return
        if mapped == "font_family":
            s = _safe_str(val_node)
            if s is not None:
                result[mapped] = s
                if mapped not in detected:
                    detected.append(mapped)
        elif mapped == "grid":
            b = _safe_bool(val_node)
            if b is not None:
                result[mapped] = b
                if mapped not in detected:
                    detected.append(mapped)
        elif mapped == "dpi":
            n = _safe_num(val_node)
            if n is not None:
                result[mapped] = int(n)
                if mapped not in detected:
                    detected.append(mapped)
        else:
            n = _safe_num(val_node)
            if n is not None:
                result[mapped] = n
                if mapped not in detected:
                    detected.append(mapped)

    for node in ast.walk(tree):
        # plt.figure(figsize=...) or plt.subplots(figsize=...)
        if isinstance(node, ast.Call):
            func = node.func
            func_name = ""
            if isinstance(func, ast.Attribute):
                func_name = func.attr
            elif isinstance(func, ast.Name):
                func_name = func.id

            if func_name in ("figure", "subplots"):
                for kw in node.keywords:
                    if kw.arg == "figsize":
                        sz = _extract_figsize(kw.value)
                        if sz:
                            result["fig_width"] = sz[0]
                            result["fig_height"] = sz[1]
                            if "figsize" not in detected:
                                detected.append("figsize")
                    if kw.arg == "dpi":
                        n = _safe_num(kw.value)
                        if n is not None:
                            result["dpi"] = int(n)
                            if "dpi" not in detected:
                                detected.append("dpi")

            # plt.rcParams.update({...}) or mpl.rcParams.update({...})
            if func_name == "update" and isinstance(func, ast.Attribute):
                obj = func.value
                is_rcparams = (
                    (isinstance(obj, ast.Attribute) and obj.attr == "rcParams") or
                    (isinstance(obj, ast.Name) and obj.id == "rcParams")
                )
                if is_rcparams and len(node.args) == 1:
                    arg = node.args[0]
                    if isinstance(arg, ast.Dict):
                        for k, v in zip(arg.keys, arg.values):
                            ks = _safe_str(k)
                            if ks:
                                apply_rcparam(ks, v)

            # sns.set_style(...)  or  sns.set_theme(style=...)
            if func_name == "set_style":
                if node.args:
                    s = _safe_str(node.args[0])
                    if s:
                        result["use_seaborn"] = True
                        result["style"] = s
                        if "seaborn_style" not in detected:
                            detected.append("seaborn_style")
            if func_name == "set_theme":
                for kw in node.keywords:
                    if kw.arg == "style":
                        s = _safe_str(kw.value)
                        if s:
                            result["use_seaborn"] = True
                            result["style"] = s
                            if "seaborn_style" not in detected:
                                detected.append("seaborn_style")

            # sns.color_palette(...)
            if func_name == "color_palette":
                if node.args:
                    s = _safe_str(node.args[0])
                    if s:
                        result["color_palette"] = s
                        if "color_palette" not in detected:
                            detected.append("color_palette")

        # plt.rcParams['key'] = value  (subscript assignment)
        if isinstance(node, ast.Assign):
            for target in node.targets:
                if isinstance(target, ast.Subscript):
                    val = target.value
                    is_rcparams = (
                        (isinstance(val, ast.Attribute) and val.attr == "rcParams") or
                        (isinstance(val, ast.Name) and val.id == "rcParams")
                    )
                    if is_rcparams:
                        key_node = target.slice
                        ks = _safe_str(key_node)
                        if ks:
                            apply_rcparam(ks, node.value)

    return ParseCodeResponse(detected_params=detected, **result)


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
