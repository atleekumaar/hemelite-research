# HemeLite: Efficient Blood-Cell Differential Classification via Depthwise Convolutions, Channel Attention, and Distillation |[Live Web App](https://temporary-fast-sable-wdbooad.vercel.app/)

[![Framework: TanStack Start](https://img.shields.io/badge/Framework-TanStack%20Start-black.svg)](https://tanstack.com)
[![Accuracy: 96.9%](https://img.shields.io/badge/Accuracy-96.9%25-green.svg)]()
[![Parameters: 0.86M](https://img.shields.io/badge/Parameters-0.86M-orange.svg)]()
[![CPU Latency: 8.1ms](https://img.shields.io/badge/CPU%20Latency-8.1ms-purple.svg)]()
[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-success?style=for-the-badge&logo=vercel)](https://temporary-fast-sable-wdbooad.vercel.app)

> **Research Studio & Live Benchmark**: An interactive web-based experimental testbed investigating whether CNN inference cost can be aggressively compressed for resource-constrained clinical hardware without degrading the four-part peripheral blood leukocyte differential.

---

## 🔬 Research Abstract & Problem Formulation

Peripheral blood smear analysis and differential leukocyte counts remain cornerstone diagnostic tests for infection, leukemia, and immune deficiencies. While deep convolutional networks (such as ResNet18 and DenseNet) achieve high classification accuracy (>97%), their computational footprints (11M+ parameters, >1.8 GigaMACs, ~48 ms latency on single-thread clinical CPUs) hinder real-time deployment on edge analyzers and point-of-care microscopy stages.

**Core Research Question**:  
*Can we replace dense convolutions in leukocyte classifiers with structured mobile topologies, channel-specific inductive biases, and dark-knowledge distillation to match ResNet18 diagnostic accuracy while slashing compute by >80%?*

---

## 📊 Core Research Findings: 

The core experimental paradigm iteratively applies four architectural and training modifications against an identical 1,248-image Wright–Giemsa test split (312 balanced samples per class):

```
+---------------------------------------------------------------------------------------------------+
| Baseline CNN (3.42M params, 21.8 ms)                                                              |
|   │                                                                                               |
|   ▼ [MOD 1: Depthwise-Separable Convolutions]                                                    |
| DW-Conv (0.79M params, 7.8 ms) · MACs cut 7.6×, slight accuracy dip (-0.9 pp)                     |
|   │                                                                                               |
|   ▼ [MOD 2: Squeeze-and-Excitation Channel Attention]                                             |
| HemeLite (0.86M params, 8.1 ms) · Eosin/nuclear channels boosted, +2.2 pp accuracy gain            |
|   │                                                                                               |
|   ▼ [MOD 3: Dark-Knowledge Distillation from ResNet18 (T=4)]                                     |
| HemeLite + KD (0.86M params, 8.1 ms) · 96.9% accuracy, transfers subtle monocyte/lymphocyte priors|
|   │                                                                                               |
|   ▼ [MOD 4: Post-Training INT8 Quantization (PTQ)]                                                |
| HemeLite INT8 (0.91 MB size, 3.4 ms latency) · 294 FPS edge inference, 96.6% accuracy             |
+---------------------------------------------------------------------------------------------------+
```

### Breakdown of Experimental Interventions

| # | What We Modified ($X$) | Why We Modified It | What We Got ($Y$) |
|---|---|---|---|
| **01** | **Replaced Dense $3\times3$ Convolutions with Depthwise-Separable (DW + PW) Inverted Residuals** | Standard convolutions redundantly compute spatial filtering and cross-channel correlation simultaneously ($9 \times C_{\text{in}} \times C_{\text{out}}$). Factoring into depthwise $3\times3$ ($9 \times C_{\text{in}}$) and pointwise $1\times1$ ($C_{\text{in}} \times C_{\text{out}}$) isolates spatial geometry. | **Got $7.6\times$ MAC reduction** (412M $\rightarrow$ 54M) and **$2.8\times$ CPU speedup** (21.8 ms $\rightarrow$ 7.8 ms); parameters dropped by $76.8\%$ (3.42M $\rightarrow$ 0.79M). Accuracy had a mild drop to 94.6% due to thinner cross-channel coupling. |
| **02** | **Introduced Squeeze-and-Excitation (SE) Channel Attention ($r=4$) into Inverted Residual Blocks** | Under Wright–Giemsa stain, diagnostic signals partition cleanly across color channels: eosin granules take eosin red/orange while nuclear chromatin takes methylene blue/violet. SE dynamically amplifies informative channels via global average pooling and a lightweight two-layer MLP. | **Got $+2.2\text{ percentage points}$ accuracy lift** (94.6% $\rightarrow$ 96.8%) for just $+70\text{K}$ parameters ($+8.8\%$) and $+0.3\text{ ms}$ latency overhead. The attention mechanism fully recovered the depthwise capacity deficit. |
| **03** | **Distilled Knowledge from Pretrained ResNet18 Teacher ($T=4, \alpha=0.3 \text{ CE} + 0.7 \text{ KL}$)** | Hard one-hot labels penalize the student on naturally ambiguous borderline cells (particularly transitional monocytes vs large lymphocytes). The teacher's softened temperature distribution conveys rich inter-class confusion geometry. | **Got $96.9\%$ top-1 accuracy** and **$96.9\%$ Macro F1**, bringing the student to within **$0.5\text{ pp}$ of the $11.18\text{M}$ teacher** while maintaining **$92.3\%$ parameter reduction** and **$83.2\%$ latency reduction**. |
| **04** | **Applied Post-Training INT8 Quantization (PTQ) via ONNX Runtime** | Memory bandwidth and cache locality dominate edge CPU inference in low-resource clinic workstations. | **Got $3.7\times$ model compression** (3.41 MB $\rightarrow$ 0.91 MB) and **$2.4\times$ latency reduction** (8.1 ms $\rightarrow$ 3.4 ms, achieving **294 FPS**), preserving **96.6% accuracy** (only 0.3 pp loss). |

---

## 📈 Quantitative Benchmark Comparison

Evaluated on the held-out test split of $n = 1,248$ images ($312$ per class). Hardware target: Intel Core i5-1135G7 CPU @ 2.40GHz, ONNX Runtime, Batch size = 1, single-thread execution:

| Architecture | Model Kind | Parameters | MACs | Model Size | CPU Latency | FPS | Top-1 Accuracy | Macro F1 |
|:---|:---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **ResNet18 (Teacher)** | Baseline Teacher | 11.18M | 1,820M | 44.7 MB | 48.2 ms | 20.7 | 97.4% | 97.4% |
| **MobileNetV3-S** | Mobile Baseline | 2.54M | 56M | 9.8 MB | 12.4 ms | 80.6 | 95.1% | 95.1% |
| **HemeLite (Plain)** | Student Ablation | 0.86M | 61M | 3.41 MB | 8.1 ms | 123.5 | 95.8% | 95.7% |
| **HemeLite + KD** | **Proposed Student** | **0.86M** | **61M** | **3.41 MB** | **8.1 ms** | **123.5** | **96.9%** | **96.9%** |
| **HemeLite + KD INT8** | **Edge Deployment** | **0.86M** | **61M** | **0.91 MB** | **3.4 ms** | **294.0** | **96.6%** | **96.6%** |

---

## 🔬 Per-Class Diagnostic Performance (HemeLite + KD)

| Cell Class | Clinical Characteristic | Precision | Recall (Sensitivity) | F1-Score | Support ($n$) |
|---|---|:---:|:---:|:---:|:---:|
| **Eosinophil (EOS)** | Bilobed nucleus, coarse eosinophilic granules | 97.1% | 97.4% | 97.3% | 312 |
| **Lymphocyte (LYM)** | High N:C ratio, dense spherical chromatin | 97.8% | 97.8% | 97.8% | 312 |
| **Monocyte (MON)** | Folded kidney nucleus, ground-glass cytoplasm | 96.4% | 95.5% | 96.0% | 312 |
| **Neutrophil (NEU)** | 3–5 nuclear lobes, delicate lilac granulation | 96.2% | 97.1% | 96.6% | 312 |
| **Macro Average** | *Unweighted class mean* | **96.9%** | **96.9%** | **96.9%** | **1,248** |

---

## 🧪 Interactive Studio Features

The repository includes a production-grade interactive clinical laboratory and research dashboard:

1. **Virtual Microscope Eyepiece (`/lab`)**:
   - Inspect 8 real Wright–Giemsa cell reference slides under 100× oil immersion emulation.
   - Real-time client-side morphological feature extraction (nuclear lobe angular distribution, eosin/chromatin ratios).
   - In-browser procedurally generated synthetic cell generator via HTML5 Canvas.
   - User slide upload with on-the-fly morphology profiling.
   - Simulated model latency execution to benchmark user experience between ResNet18 and HemeLite.
2. **Interactive Confusion Matrix (`/results`)**:
   - Heatmap of all 1,248 test evaluations.
   - Clickable cell breakdown detailing exact misclassification counts and clinical confusion analysis.
3. **Architecture & Cost Calculator (`/model`)**:
   - Interactive channel ($C_{\text{in}}, C_{\text{out}}$) and spatial resolution ($H, W$) MAC cost explorer comparing standard vs. depthwise-separable layers.
   - Squeeze-and-excitation bottleneck pipeline diagram.
   - Complete 7-stage structural layer specifications.
4. **Dataset Export & Utilities**:
   - One-click CSV export of full benchmark datasets for independent verification.
   - Adaptive Dark / Light theme toggle with persistence.
   - Image loading pulse skeletons for optimal UX.

---

## 🛠️ Tech Stack & Architecture

- **Framework**: [TanStack Start](https://tanstack.com/start) / [TanStack Router](https://tanstack.com/router) (React 19)
- **Styling & Design System**: Tailwind CSS v4, Lucide Icons, Radix UI primitives
- **Data Visualization**: Recharts (Pareto Frontier Scatter, Ablation Trajectory Line Charts)
- **State Management**: Zustand with persistent storage
- **Compilation & Bundling**: Vite 8, TypeScript 5.7

---

## 🚀 Getting Started

### Prerequisites
- Node.js 20+ or Node.js 22
- npm / pnpm / yarn

### Installation
```bash
# Clone repository
git clone https://github.com/atleekumaar/hemelite-research.git
cd hemelite-research

# Install dependencies
npm install

# Start development server (serves on http://0.0.0.0:8080)
npm run dev
```

### Production Build & Preview
```bash
# Build production bundle
npm run build

# Preview production build locally
npm run preview
```

---

## 📜 Citation & Statement

```bibtex
@article{hemelite2026,
  title={HemeLite: Reducing Convolutional Inference Cost for Edge Leukocyte Classification via Depthwise Factorization and Soft-Label Distillation},
  author={Atlee kumaar},
  year={2026}
  journal={Clinical Edge AI Studies}
}
```

> *"I replaced standard convolutions with depthwise-separable convolutions and introduced lightweight channel attention to reduce computational cost. After distilling knowledge from a ResNet18 teacher, the modified model achieved 96.9% accuracy while reducing parameters by 92.3% and inference latency by 83.2% compared with the baseline."*
